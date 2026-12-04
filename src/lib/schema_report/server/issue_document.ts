import "server-only";
import { z } from "zod";
import type { Section_Name, Subsection_Ref } from "@/stores/schema_drift";
import { STAT_SLIDE_SOURCES } from "@/stores/slide_sources";
import { render_row } from "../render_rows";
import {
  EXPORT_LAYOUT_SLUG,
  ISSUE_SLUGS,
  MAX_PATH_SEGMENTS,
  MAX_REPORT_ITEMS,
  section_from_slug,
  section_slug,
} from "../report_constants";
import {
  Found_In_Schema,
  Json_Type_Schema,
  Missing_Section_Received_Schema,
  type Report_Item,
  Sections_Found_Schema,
  Segment_Schema,
  Unknown_Count_Schema,
} from "../report_wire_schema";
import { describe_expected, fnv1a_64, resolve_path } from "../schema_walker";
import { PRODUCTION_REPO } from "./report_config";

export const MAX_ROWS = 100;
/** As many as one report can hold, so a single report is always filed whole. */
export const MAX_NEW_ROWS_PER_WRITE = MAX_REPORT_ITEMS;
export const MAX_BODY_CHARS = 30000;
export const MAX_HIDDEN_ROWS = 100;
const MAX_BUILDS = 10;
const ROW_TEXT_PAD_LIMIT = 100;
const SCHEMA_FILE = "src/types/TikTok_Data_Schema.ts";

const MARKER_PATTERN = /^<!-- ttwrapped:schema-drift:v2 sections=([a-z0-9,-]{1,1000}) -->/;
/** Issues filed before an issue could cover several sections. */
const MARKER_V1_PATTERN = /^<!-- ttwrapped:schema-drift:v1 section=([a-z0-9-]{1,64}) -->/;
const STATE_PATTERN = /<!-- ttwrapped-drift-state:v[12] ([A-Za-z0-9+/]{1,80000}={0,2}) -->/;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TYPE_NAME = "(string|number|boolean|array|object|null|undefined)";
const EXPECTED_PATTERN = new RegExp(`^${TYPE_NAME}( \\| ${TYPE_NAME}){0,6}$`);

const Day_Schema = z.string().regex(DAY_PATTERN);
const Build_Schema = z.string().regex(/^([0-9a-f]{7}|dev)$/);
const Days_Schema = z.number().int().min(1).max(1_000_000);
const Path_Schema = z.array(Segment_Schema).max(MAX_PATH_SEGMENTS);
const Row_Id_Schema = z.string().regex(/^[0-9a-f]{16}$/);
const Slug_Schema = z.string().refine((slug) => ISSUE_SLUGS.includes(slug));
const Row_Base = { id: Row_Id_Schema, section: Slug_Schema, first: Day_Schema, last: Day_Schema, days: Days_Schema };

const Drift_Row_Schema = z.discriminatedUnion("kind", [
  z.strictObject({ ...Row_Base, kind: z.literal("missing_section"), received: Missing_Section_Received_Schema }),
  z.strictObject({
    ...Row_Base,
    kind: z.literal("invalid_subsection"),
    path: Path_Schema.min(1),
    received: Json_Type_Schema,
    expected: z.string().max(100).regex(EXPECTED_PATTERN),
  }),
  z.strictObject({
    ...Row_Base,
    kind: z.literal("found_elsewhere"),
    path: z.tuple([Segment_Schema]),
    found_in: Found_In_Schema,
    fits: z.boolean(),
  }),
  z.strictObject({ ...Row_Base, kind: z.literal("unknown_key"), path: Path_Schema, count_max: Unknown_Count_Schema }),
  z.strictObject({ ...Row_Base, kind: z.literal("unknown_section"), count_max: Unknown_Count_Schema }),
  z.strictObject({ ...Row_Base, kind: z.literal("unrecognised_export"), sections_found: Sections_Found_Schema }),
]);

const Drift_State_Schema = z.strictObject({
  v: z.literal(2),
  sections: z.array(Slug_Schema).min(1).max(ISSUE_SLUGS.length),
  first_seen: Day_Schema,
  last_seen: Day_Schema,
  days_seen: Days_Schema,
  builds: z.array(Build_Schema).max(MAX_BUILDS),
  reopened_builds: z.array(Build_Schema).max(MAX_BUILDS),
  rows: z.array(Drift_Row_Schema).max(MAX_ROWS),
  hidden: z.array(Row_Id_Schema).max(MAX_HIDDEN_ROWS),
});

export type Drift_Row = z.infer<typeof Drift_Row_Schema>;
export type Drift_State = z.infer<typeof Drift_State_Schema>;
export type Issue_Document = { state: Drift_State; body: string };

export function issue_marker(slugs: string[]): string {
  return `<!-- ttwrapped:schema-drift:v2 sections=${slugs.join(",")} -->`;
}

/**
 * The section slugs an issue covers, from its body marker (one slug for issues filed before an issue could cover
 * several), or null when the body is not one of ours.
 */
export function parse_issue_slugs(body: string): string[] | null {
  const v1_slug = MARKER_V1_PATTERN.exec(body)?.[1];
  if (v1_slug) return ISSUE_SLUGS.includes(v1_slug) ? [v1_slug] : null;

  const slugs = MARKER_PATTERN.exec(body)?.[1]?.split(",");
  return slugs && is_slug_list(slugs) ? slugs : null;
}

/** Issue titles are built from constants only: up to three section names, then how many more. */
export function issue_title(slugs: string[]): string {
  const names = slugs.map((slug) => section_from_slug(slug) ?? "export layout");
  const shown = names.slice(0, 3).join(", ");
  return names.length > 3 ? `Schema drift: ${shown} and ${names.length - 3} more` : `Schema drift: ${shown}`;
}

/** The issue slug an item is filed under: its section's, or the export layout's for top-level findings. */
export function get_item_slug(item: Report_Item): string {
  return "section" in item ? section_slug(item.section) : EXPORT_LAYOUT_SLUG;
}

/** Slugs listed once each, in issue order. */
export function sort_slugs(slugs: Iterable<string>): string[] {
  const unique = new Set(slugs);
  return ISSUE_SLUGS.filter((slug) => unique.has(slug));
}

export function get_row_id(item: Report_Item): string {
  switch (item.kind) {
    case "missing_section":
      return hash_row_identity(item.kind, item.section, [], item.received);
    case "invalid_subsection":
      return hash_row_identity(item.kind, item.section, item.path, item.received);
    case "found_elsewhere":
      return hash_row_identity(item.kind, item.section, item.path, `${item.found_in}|${item.fits}`);
    case "unknown_key":
      return hash_row_identity(item.kind, item.section, item.path, "");
    case "unknown_section":
      return hash_row_identity(item.kind, EXPORT_LAYOUT_SLUG, [], "");
    case "unrecognised_export":
      return hash_row_identity(item.kind, EXPORT_LAYOUT_SLUG, [], item.sections_found);
  }
}

/** Rows the issue has neither listed nor hidden (see `hidden` in merge_state). */
export function count_new_rows(state: Drift_State | null, items: Report_Item[]): number {
  const known_ids = new Set([...(state?.rows.map((row) => row.id) ?? []), ...(state?.hidden ?? [])]);
  return new Set(items.map(get_row_id).filter((id) => !known_ids.has(id))).size;
}

/**
 * Whether `next` (merged and rendered from `previous`) shows something new: a new day, a new build or a row that
 * was not listed. Rows that only end up hidden, for lack of room or by the body limit, are not news.
 */
export function has_visible_change(previous: Drift_State | null, next: Drift_State): boolean {
  if (!previous) return true;
  const listed_ids = new Set(previous.rows.map((row) => row.id));
  return (
    next.last_seen !== previous.last_seen ||
    next.builds.join() !== previous.builds.join() ||
    next.rows.some((row) => !listed_ids.has(row.id))
  );
}

/**
 * Folds validated report items into the issue state (or a fresh one when `previous` is null or undecodable).
 * Per row and per issue it tracks first/last UTC day and the number of distinct days seen, never report counts.
 * At most one report's worth of new rows per write (50); when the issue holds 100 rows the oldest single-day row is
 * evicted, otherwise the new row is dropped. The ids of evicted or dropped rows (here or by the body limit) go into
 * `hidden`, which stops growing at 100 ids, so each such row is counted once as not shown and is never added back.
 */
export function merge_state(
  previous: Drift_State | null,
  slugs: string[],
  items: Report_Item[],
  today: string,
  build: string,
): Drift_State {
  const state: Drift_State = previous ? structuredClone(previous) : create_empty_state(slugs, today);

  if (state.last_seen !== today) {
    state.last_seen = today;
    state.days_seen += 1;
  }
  if (!state.builds.includes(build)) state.builds = [...state.builds, build].slice(-MAX_BUILDS);

  let added = 0;
  for (const item of items) {
    const row = create_row(item, today);
    if (state.hidden.includes(row.id)) continue;
    const existing = state.rows.find((candidate) => candidate.id === row.id);
    if (existing) {
      touch_row(existing, row, today);
      continue;
    }
    if (added >= MAX_NEW_ROWS_PER_WRITE) continue;
    if (state.rows.length >= MAX_ROWS && !evict_row(state, true)) {
      hide_row(state, row.id);
      continue;
    }
    state.rows.push(row);
    added += 1;
  }

  state.rows.sort(compare_rows);
  return state;
}

export function add_reopened_build(state: Drift_State, build: string): Drift_State {
  if (state.reopened_builds.includes(build)) return state;
  return { ...state, reopened_builds: [...state.reopened_builds, build].slice(-MAX_BUILDS) };
}

/** Renders the body, evicting rows (single-day rows first) until it is under 30,000 characters. */
export function render_issue_document(state: Drift_State): Issue_Document {
  const current = structuredClone(state);
  let body = render_issue_body(current);
  while (body.length >= MAX_BODY_CHARS && current.rows.length) {
    if (!evict_row(current, true)) evict_row(current, false);
    body = render_issue_body(current);
  }
  return { state: current, body };
}

export function render_issue_body(state: Drift_State): string {
  const subject = format_subject(state.sections);
  const rows = state.rows.map((row) => ({ row, text: render_state_row(row) }));
  const width = Math.min(Math.max(0, ...rows.map(({ text }) => text.length)), ROW_TEXT_PAD_LIMIT);
  const row_lines = rows.map(
    ({ row, text }) => `${text.padEnd(width)}   [first ${row.first}, last ${row.last}, ${format_days(row.days)}]`,
  );

  return [
    issue_marker(state.sections),
    `**Automated, unverified report.** Visitors' browsers found parts of their TikTok export that don't match TTWrapped's schema for ${subject}. Reports are anonymous and can be forged; reproduce with a fresh export before changing the schema. No values from any export are included; new field names are never published, only counts.`,
    "",
    `- First seen: ${state.first_seen} · Last seen: ${state.last_seen} · Seen on ${format_days(state.days_seen)}`,
    `- Builds: ${state.builds.join(", ")}`,
    "",
    "```text",
    ...row_lines,
    "```",
    ...(state.hidden.length ? [format_not_shown(state.hidden.length)] : []),
    "",
    ...render_impact(state.rows),
    "",
    ...render_fix_steps(state),
    "",
    "What the server accepts: src/app/api/schema-report/route.ts",
    `Close as "completed" when fixed (a later build that still fails reopens it once). Close as "not planned" to ignore the rows listed. Don't edit this text; comment instead.`,
    `<!-- ttwrapped-drift-state:v2 ${encode_state(state)} -->`,
  ].join("\n");
}

export function encode_state(state: Drift_State): string {
  return Buffer.from(JSON.stringify(state), "utf8").toString("base64");
}

/**
 * Reads the hidden state back from an issue body. Returns null when it is missing, edited or otherwise
 * undecodable; the caller then rebuilds it from the current report and keeps the same issue.
 */
export function decode_state(body: string, slugs: string[]): Drift_State | null {
  const encoded = STATE_PATTERN.exec(body)?.[1];
  if (!encoded) return null;

  let json: unknown;
  try {
    json = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
  } catch {
    return null;
  }

  const parsed = Drift_State_Schema.safeParse(upgrade_v1_state(json));
  if (!parsed.success || parsed.data.sections.join() !== slugs.join()) return null;

  const rows: Drift_Row[] = [];
  for (const row of parsed.data.rows) {
    const item = parsed.data.sections.includes(row.section) ? to_report_item(row) : null;
    if (!item) return null;
    const id = get_row_id(item);
    if (!rows.some((existing) => existing.id === id)) rows.push({ ...row, id });
  }
  const hidden = parsed.data.hidden.filter((id) => !rows.some((row) => row.id === id));
  return { ...parsed.data, rows, hidden };
}

/** A state from before an issue could cover several sections, in the current shape. */
function upgrade_v1_state(json: unknown): unknown {
  if (!is_record(json) || json.v !== 1) return json;
  const { section, rows, ...rest } = json;
  return {
    ...rest,
    v: 2,
    sections: [section],
    rows: Array.isArray(rows) ? rows.map((row: unknown) => (is_record(row) ? { ...row, section } : row)) : rows,
  };
}

function is_record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function is_slug_list(slugs: string[]): boolean {
  return slugs.length > 0 && slugs.join() === sort_slugs(slugs).join() && slugs.length === new Set(slugs).size;
}

function create_empty_state(slugs: string[], today: string): Drift_State {
  return {
    v: 2,
    sections: sort_slugs(slugs),
    first_seen: today,
    last_seen: today,
    days_seen: 1,
    builds: [],
    reopened_builds: [],
    rows: [],
    hidden: [],
  };
}

function create_row(item: Report_Item, today: string): Drift_Row {
  const base = { id: get_row_id(item), section: get_item_slug(item), first: today, last: today, days: 1 };
  switch (item.kind) {
    case "missing_section":
      return { ...base, kind: item.kind, received: item.received };
    case "invalid_subsection": {
      const node = resolve_path(item.section, item.path);
      const expected = node ? describe_expected(node) : "undefined";
      return { ...base, kind: item.kind, path: item.path, received: item.received, expected };
    }
    case "found_elsewhere":
      return { ...base, kind: item.kind, path: item.path, found_in: item.found_in, fits: item.fits };
    case "unknown_key":
      return { ...base, kind: item.kind, path: item.path, count_max: item.count };
    case "unknown_section":
      return { ...base, kind: item.kind, count_max: item.count };
    case "unrecognised_export":
      return { ...base, kind: item.kind, sections_found: item.sections_found };
  }
}

function touch_row(row: Drift_Row, incoming: Drift_Row, today: string) {
  if (row.last !== today) {
    row.last = today;
    row.days += 1;
  }
  if ("count_max" in row && "count_max" in incoming) {
    row.count_max = Math.max(row.count_max, incoming.count_max) as Drift_Row_Count;
  }
}

type Drift_Row_Count = Extract<Drift_Row, { kind: "unknown_key" }>["count_max"];

function evict_row(state: Drift_State, single_day_only: boolean): boolean {
  let oldest_index = -1;
  state.rows.forEach((row, index) => {
    if (single_day_only && row.days !== 1) return;
    const oldest = state.rows[oldest_index];
    if (!oldest || row.last < oldest.last || (row.last === oldest.last && row.first < oldest.first)) {
      oldest_index = index;
    }
  });
  if (oldest_index === -1) return false;
  const [evicted] = state.rows.splice(oldest_index, 1);
  if (!evicted) return false;
  hide_row(state, evicted.id);
  return true;
}

function hide_row(state: Drift_State, id: string) {
  if (state.hidden.length < MAX_HIDDEN_ROWS && !state.hidden.includes(id)) state.hidden = [...state.hidden, id];
}

function render_state_row(row: Drift_Row): string {
  const item = to_report_item(row);
  if (!item) return "(unreadable row)";
  return render_row(item, row.kind === "invalid_subsection" ? row.expected : undefined);
}

function to_report_item(row: Drift_Row): Report_Item | null {
  const section: Section_Name | null = section_from_slug(row.section);
  switch (row.kind) {
    case "missing_section":
      return section ? { kind: row.kind, section, received: row.received } : null;
    case "invalid_subsection":
      return section ? { kind: row.kind, section, path: row.path, received: row.received } : null;
    case "found_elsewhere":
      return section ? { kind: row.kind, section, path: row.path, found_in: row.found_in, fits: row.fits } : null;
    case "unknown_key":
      return section ? { kind: row.kind, section, path: row.path, count: row.count_max } : null;
    case "unknown_section":
      return section ? null : { kind: row.kind, count: row.count_max };
    case "unrecognised_export":
      return section ? null : { kind: row.kind, sections_found: row.sections_found };
  }
}

/** By section, then path with a parent before its children ("Comment: section missing" before "Comment > ..."). */
function compare_rows(a: Drift_Row, b: Drift_Row): number {
  const by_section = ISSUE_SLUGS.indexOf(a.section) - ISSUE_SLUGS.indexOf(b.section);
  if (by_section) return by_section;
  const a_path = "path" in a ? a.path : [];
  const b_path = "path" in b ? b.path : [];
  for (const [index, segment] of a_path.entries()) {
    const other = b_path[index];
    if (other === undefined) break;
    if (segment !== other) return segment < other ? -1 : 1;
  }
  return a_path.length - b_path.length || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0);
}

/** "**Ads and data**", "**Profile** and **the export layout**", "**Comment**, **Post** and **Profile**". */
function format_subject(slugs: string[]): string {
  const names = slugs.map((slug) => `**${section_from_slug(slug) ?? "the export layout"}**`);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");
}

/** What visitors miss: the slides the listed rows skip, and how the app treats the rest. */
function render_impact(rows: Drift_Row[]): string[] {
  const skipped = STAT_SLIDE_SOURCES.filter((slide) =>
    slide.depends_on.some((ref) => rows.some((row) => does_row_skip(row, ref))),
  );
  return [
    "**Impact**",
    `- Slides skipped: ${skipped.length ? skipped.map((slide) => slide.label).join(", ") : "none"}`,
    "- A subsection with a missing or mistyped line above is read as empty, as is a missing section; unrecognised fields and sections are ignored.",
  ];
}

/** A slide is skipped when a subsection it reads, or that subsection's whole section, fell back. */
function does_row_skip(row: Drift_Row, ref: Subsection_Ref): boolean {
  if (row.kind === "unrecognised_export") return true;
  if (row.section !== section_slug(ref.section)) return false;
  if (row.kind === "missing_section") return true;
  return (row.kind === "invalid_subsection" || row.kind === "found_elsewhere") && row.path[0] === ref.subsection;
}

function render_fix_steps(state: Drift_State): string[] {
  const build = state.builds.at(-1);
  const schema =
    build && build !== "dev" ? `https://github.com/${PRODUCTION_REPO}/blob/${build}/${SCHEMA_FILE}` : SCHEMA_FILE;
  return [
    "**To fix**",
    "- Reproduce: put a fresh TikTok export in `schema_samples/` and run `pnpm schema:check`.",
    `- Schema as of the last build: ${schema}`,
    ...(state.rows.some((row) => row.kind === "found_elsewhere")
      ? [
          "- Found elsewhere: if TikTok moved it, add the place to `newer_layout_locations` in `src/stores/constants.ts`; if its format differs, update the schema too.",
        ]
      : []),
  ];
}

function hash_row_identity(kind: string, section: string, path: string[], received: string): string {
  return fnv1a_64(JSON.stringify([kind, section, path.join("\u001f"), received]));
}

function format_not_shown(count: number): string {
  return count >= MAX_HIDDEN_ROWS ? `(+${count} or more rows not shown)` : `(+${count} more rows not shown)`;
}

function format_days(days: number): string {
  return days === 1 ? "1 day" : `${days} days`;
}
