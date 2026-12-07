import "server-only";
import { z } from "zod";
import { limit_shape, merge_shapes } from "@/stores/field_shape";
import type { Loss, Section_Name, Subsection_Ref } from "@/stores/schema_drift";
import { STAT_SLIDE_SOURCES, is_slide_lost } from "@/stores/slide_sources";
import { render_row, render_shape_lines } from "../render_rows";
import {
  EXPORT_LAYOUT_SLUG,
  ISSUE_SLUGS,
  MAX_PATH_SEGMENTS,
  MAX_REPORT_ITEMS,
  section_from_slug,
  section_slug,
} from "../report_constants";
import {
  Field_Shape_Schema,
  Found_In_Schema,
  Item_Share_Schema,
  Json_Type_Schema,
  Loss_Schema,
  Missing_Section_Received_Schema,
  New_Field_Fields,
  type Report_Item,
  Sections_Found_Schema,
  Segment_Schema,
  type Unknown_Count,
  Unknown_Count_Schema,
  get_item_loss,
  is_new_content,
} from "../report_wire_schema";
import { describe_expected, fnv1a_64, resolve_path } from "../schema_walker";
import { PRODUCTION_REPO } from "./report_config";

export const MAX_ROWS = 100;
/** As many as one report can hold, so a single report is always filed whole. */
export const MAX_NEW_ROWS_PER_WRITE = MAX_REPORT_ITEMS;
/** Room for a report of the maximum size with its state; GitHub allows 65,536. */
export const MAX_BODY_CHARS = 60000;
export const MAX_HIDDEN_ROWS = 100;
const MAX_BUILDS = 10;
const ROW_TEXT_PAD_LIMIT = 100;
const SCHEMA_FILE = "src/types/TikTok_Data_Schema.ts";
const TERMS_FILE = "src/stores/field_names.ts";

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
  z.strictObject({
    ...Row_Base,
    kind: z.literal("missing_section"),
    received: Missing_Section_Received_Schema,
    loss: Loss_Schema.optional(),
  }),
  z.strictObject({
    ...Row_Base,
    kind: z.literal("invalid_subsection"),
    path: Path_Schema.min(1),
    received: Json_Type_Schema,
    expected: z.string().max(100).regex(EXPECTED_PATTERN),
    loss: Loss_Schema.optional(),
    share: Item_Share_Schema.optional(),
    shape: Field_Shape_Schema.optional(),
  }),
  z.strictObject({
    ...Row_Base,
    kind: z.literal("found_elsewhere"),
    path: z.tuple([Segment_Schema]),
    found_in: Found_In_Schema,
    fits: z.boolean(),
    loss: Loss_Schema.optional(),
    shape: Field_Shape_Schema.optional(),
  }),
  z.strictObject({
    ...Row_Base,
    kind: z.literal("unknown_key"),
    path: Path_Schema,
    under: Found_In_Schema.optional(),
    count_max: Unknown_Count_Schema,
    ...New_Field_Fields,
  }),
  z.strictObject({ ...Row_Base, kind: z.literal("undescribed"), path: Path_Schema.min(1), shape: Field_Shape_Schema }),
  z.strictObject({
    ...Row_Base,
    kind: z.literal("unknown_section"),
    count_max: Unknown_Count_Schema,
    ...New_Field_Fields,
  }),
  z.strictObject({ ...Row_Base, kind: z.literal("unrecognised_export"), sections_found: Sections_Found_Schema }),
]);

const Drift_State_Schema = z.strictObject({
  v: z.literal(2),
  sections: z.array(Slug_Schema).min(1).max(ISSUE_SLUGS.length),
  first_seen: Day_Schema,
  last_seen: Day_Schema,
  days_seen: Days_Schema,
  builds: z.array(Build_Schema).max(MAX_BUILDS),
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

/**
 * Issue titles are built from constants only: up to three names of sections with something the app could not read, then
 * how many more, and how many others only have new content. With new content alone, its sections are named.
 */
export function issue_title(items: Report_Item[]): string {
  const slugs = sort_slugs(items.map(get_item_slug));
  const unreadable = sort_slugs(items.filter((item) => !is_new_content(item)).map(get_item_slug));
  const names = (unreadable.length ? unreadable : slugs).map((slug) => section_from_slug(slug) ?? "export layout");
  const more = names.length > 3 ? ` and ${names.length - 3} more` : "";
  const title = `${unreadable.length ? "Schema drift" : "New in the export"}: ${names.slice(0, 3).join(", ")}${more}`;

  const new_only_count = slugs.length - names.length;
  if (!new_only_count) return title;
  return `${title} (new fields in ${new_only_count} other ${new_only_count === 1 ? "section" : "sections"})`;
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
      return hash_row_identity(item.kind, item.section, item.path, item.name ? `${item.under ?? ""}|${item.name}` : "");
    case "undescribed":
      return hash_row_identity(item.kind, item.section, item.path, "");
    case "unknown_section":
      return hash_row_identity(item.kind, EXPORT_LAYOUT_SLUG, [], item.name ?? "");
    case "unrecognised_export":
      return hash_row_identity(item.kind, EXPORT_LAYOUT_SLUG, [], item.sections_found);
  }
}

/** The ids of the rows the issue lists or hides (see `hidden` in merge_state). */
export function get_known_row_ids(state: Drift_State | null): Set<string> {
  return new Set([...(state?.rows.map((row) => row.id) ?? []), ...(state?.hidden ?? [])]);
}

/**
 * Whether `next` (merged and rendered from `previous`) shows something new: a new day, a new build, a row that was not
 * listed, more of a row's contents or a greater loss. Rows that only end up hidden, for lack of room or by the body limit, are not news.
 */
export function has_visible_change(previous: Drift_State | null, next: Drift_State): boolean {
  if (!previous) return true;
  const listed = new Map(previous.rows.map((row) => [row.id, get_row_text(row)]));
  return (
    next.last_seen !== previous.last_seen ||
    next.builds.join() !== previous.builds.join() ||
    next.rows.some((row) => listed.get(row.id) !== get_row_text(row))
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

/** Renders the body, evicting rows (single-day rows first) until it is under `MAX_BODY_CHARS`. */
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
  const lost = state.rows.filter((row) => get_item_loss(row) !== "none");
  const harmless = state.rows.filter((row) => get_item_loss(row) === "none" && !is_new_content(row));
  const new_content = state.rows.filter(is_new_content);

  return [
    issue_marker(state.sections),
    `**Automated, unverified report.** Visitors' browsers found parts of their TikTok export that don't match TTWrapped's schema for ${subject}. Reports are anonymous and can be forged; reproduce with a fresh export before changing the schema. No values from any export are included.`,
    "",
    `- First seen: ${state.first_seen} · Last seen: ${state.last_seen} · Seen on ${format_days(state.days_seen)}`,
    `- Builds: ${state.builds.join(", ")}`,
    ...render_row_block("**Couldn't be read** (the app leaves this out or shows it as empty)", lost),
    ...render_row_block("**Differs from the schema** (the app still shows everything it uses)", harmless),
    ...render_row_block("**New in the export** (ignored until the schema has it)", new_content),
    ...(new_content.length
      ? [
          `\`?\` stands for words that aren't known export terms (listed in \`${TERMS_FILE}\`), \`*\` for keys that look like data, such as usernames or ids.`,
        ]
      : []),
    ...(state.hidden.length ? ["", format_not_shown(state.hidden.length)] : []),
    "",
    ...render_impact(state.rows),
    "",
    ...render_fix_steps(state),
    "",
    "What the server accepts: src/app/api/schema-report/route.ts",
    `Close as "completed" when fixed; if a later build still reports these rows, they are filed again in a new issue. Close as "not planned" to ignore the rows listed. New rows are always filed in a new issue, or in one already open for the section: a closed issue is never reopened. Don't edit this text; comment instead.`,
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

  const parsed = Drift_State_Schema.safeParse(upgrade_state(json));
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

/**
 * A state in the current shape. Drops `reopened_builds`, which builds that reopened closed issues kept, and gives a
 * state from before an issue could cover several sections its section list.
 */
function upgrade_state(json: unknown): unknown {
  if (!is_record(json)) return json;
  const upgraded = { ...json };
  delete upgraded.reopened_builds;
  if (upgraded.v !== 1) return upgraded;
  const { section, rows, ...rest } = upgraded;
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
    rows: [],
    hidden: [],
  };
}

function create_row(item: Report_Item, today: string): Drift_Row {
  const base = { id: get_row_id(item), section: get_item_slug(item), first: today, last: today, days: 1 };
  switch (item.kind) {
    case "invalid_subsection": {
      const node = resolve_path(item.section, item.path);
      return { ...item, ...base, expected: node ? describe_expected(node) : "undefined" };
    }
    case "unknown_key":
    case "unknown_section": {
      const { count, ...rest } = item;
      return { ...rest, ...base, count_max: count };
    }
    default:
      return { ...item, ...base };
  }
}

function touch_row(row: Drift_Row, incoming: Drift_Row, today: string) {
  if (row.last !== today) {
    row.last = today;
    row.days += 1;
  }
  if ("count_max" in row && "count_max" in incoming) {
    row.count_max = Math.max(row.count_max, incoming.count_max) as Unknown_Count;
  }
  if ("shape" in row && "shape" in incoming && row.shape && incoming.shape) {
    row.shape = limit_shape(merge_shapes(row.shape, incoming.shape));
  }
  if ("share" in row && "share" in incoming && row.share !== incoming.share) row.share = "some";
  if (row.kind === "missing_section" || row.kind === "invalid_subsection" || row.kind === "found_elsewhere") {
    row.loss = get_greater_loss(row, incoming);
  }
}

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

function render_row_block(heading: string, rows: Drift_Row[]): string[] {
  if (!rows.length) return [];
  const texts = rows.map(render_state_row);
  const width = Math.min(Math.max(...texts.map((text) => text.length)), ROW_TEXT_PAD_LIMIT);
  const lines = rows.flatMap((row, index) => [
    `${texts[index]!.padEnd(width)}   [first ${row.first}, last ${row.last}, ${format_days(row.days)}]`,
    ...render_row_contents(row),
  ]);
  return ["", heading, "```text", ...lines, "```"];
}

function render_state_row(row: Drift_Row): string {
  const item = to_report_item(row);
  if (!item) return "(unreadable row)";
  return render_row(item, row.kind === "invalid_subsection" ? row.expected : undefined);
}

function render_row_contents(row: Drift_Row): string[] {
  const item = to_report_item(row);
  return item ? render_shape_lines(item) : [];
}

/** Everything about a row the body shows, including the block it is in, except for when it was seen. */
function get_row_text(row: Drift_Row): string {
  return [get_item_loss(row), render_state_row(row), ...render_row_contents(row)].join("\n");
}

function to_report_item(row: Drift_Row): Report_Item | null {
  const section: Section_Name | null = section_from_slug(row.section);
  switch (row.kind) {
    case "missing_section":
      return section && { kind: row.kind, section, received: row.received, loss: row.loss };
    case "invalid_subsection": {
      const { kind, path, received, loss, share, shape } = row;
      return section && { kind, section, path, received, loss, share, shape };
    }
    case "found_elsewhere": {
      const { kind, path, found_in, fits, loss, shape } = row;
      return section && { kind, section, path, found_in, fits, loss, shape };
    }
    case "unknown_key": {
      const { kind, path, under, count_max, name, shape } = row;
      return section && { kind, section, path, under, count: count_max, name, shape };
    }
    case "undescribed":
      return section && { kind: row.kind, section, path: row.path, shape: row.shape };
    case "unknown_section":
      return section ? null : { kind: row.kind, count: row.count_max, name: row.name, shape: row.shape };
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
  return a_path.length - b_path.length || compare_text(a.kind, b.kind) || compare_text(get_name(a), get_name(b));
}

function get_name(row: Drift_Row): string {
  return "name" in row ? (row.name ?? "") : "";
}

function compare_text(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** "**Ads and data**", "**Profile** and **the export layout**", "**Comment**, **Post** and **Profile**". */
function format_subject(slugs: string[]): string {
  const names = slugs.map((slug) => `**${section_from_slug(slug) ?? "the export layout"}**`);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");
}

/** What visitors miss: the slides the listed rows skip, and the subsections they leave incomplete. */
function render_impact(rows: Drift_Row[]): string[] {
  const skipped = STAT_SLIDE_SOURCES.filter((slide) =>
    is_slide_lost(slide, (ref) => rows.some((row) => does_row_skip(row, ref))),
  );
  const in_part = new Set(
    rows.flatMap((row) =>
      row.kind === "invalid_subsection" && row.loss === "some"
        ? [`${section_from_slug(row.section)} > ${row.path[0]}`]
        : [],
    ),
  );
  return [
    "**Impact**",
    `- Slides skipped: ${skipped.length ? skipped.map((slide) => slide.label).join(", ") : "none"}`,
    ...(in_part.size ? [`- Shown in part: ${[...in_part].join(", ")}`] : []),
  ];
}

/** A slide is skipped when the app has nothing of a subsection it reads, or of that subsection's whole section. */
function does_row_skip(row: Drift_Row, ref: Subsection_Ref): boolean {
  if (get_item_loss(row) !== "all") return false;
  if (row.kind === "unrecognised_export") return true;
  if (row.section !== section_slug(ref.section)) return false;
  if (row.kind === "missing_section") return true;
  return (row.kind === "invalid_subsection" || row.kind === "found_elsewhere") && row.path[0] === ref.subsection;
}

function render_fix_steps(state: Drift_State): string[] {
  const build = state.builds.at(-1);
  const schema =
    build && build !== "dev" ? `https://github.com/${PRODUCTION_REPO}/blob/${build}/${SCHEMA_FILE}` : SCHEMA_FILE;
  const { rows } = state;
  const has_missing_field = rows.some((row) => row.kind === "invalid_subsection" && row.received === "undefined");
  const has_new_field = rows.some((row) => row.kind === "unknown_key" && row.name);

  return [
    "**To fix**",
    "- Reproduce: put a fresh TikTok export in `schema_samples/` and run `pnpm schema:check`, which prints the same lines.",
    `- Schema as of the last build: ${schema}`,
    ...(has_missing_field
      ? [
          "- Got missing: look for a new field next to it first. Missing in every item usually means TikTok renamed it: add the new name to `other_names` in `src/stores/constants.ts`. Make the field `.optional()` only if nothing replaced it.",
        ]
      : []),
    ...(has_new_field
      ? [
          "- New fields: add them to the schema with the contents listed, as `.optional()` because older exports don't have them. One listed as (under ...) also needs that place in `newer_layout_locations` in `src/stores/constants.ts`.",
        ]
      : []),
    ...(rows.some((row) => row.kind === "undescribed")
      ? ["- Contents not in the schema yet: replace the placeholder schema with the contents listed."]
      : []),
    ...(rows.some((row) => row.kind === "found_elsewhere")
      ? [
          "- Found elsewhere: if TikTok moved it, add the place to `newer_layout_locations` in `src/stores/constants.ts`; if its format differs, update the schema too.",
        ]
      : []),
  ];
}

function get_greater_loss(...rows: Drift_Row[]): Loss {
  const losses = rows.map(get_item_loss);
  return losses.includes("all") ? "all" : losses.includes("some") ? "some" : "none";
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
