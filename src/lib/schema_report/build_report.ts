import { limit_shape, merge_shapes } from "@/stores/field_shape";
import type { Schema_Issue, Section_Name } from "@/stores/schema_drift";
import {
  FOUND_IN_VALUES,
  MAX_MISSING_SECTIONS,
  MAX_PATH_SEGMENTS,
  MAX_REPORT_BYTES,
  MAX_REPORT_ITEMS,
  MAX_UNKNOWN_COUNT,
  REPORT_VERSION,
  SECTION_NAMES,
} from "./report_constants";
import {
  type Report_Item,
  Report_Item_Schema,
  type Report_Request,
  type Unknown_Count,
  get_envelope_key,
  get_item_loss,
  is_new_content,
  is_valid_envelope,
} from "./report_wire_schema";
import { type Root_Schema, check_report_item, schema_fingerprint } from "./schema_walker";

/** The request body plus how many accepted items the 50-item and byte caps left out (for "+N more not included"). */
export type Built_Report = { report: Report_Request; omitted_count: number };

const KIND_ORDER: Report_Item["kind"][] = [
  "missing_section",
  "invalid_subsection",
  "found_elsewhere",
  "unknown_key",
  "undescribed",
  "unknown_section",
  "unrecognised_export",
];

/**
 * Converts the store's schema issues into the exact request body the server accepts. Pure.
 * New fields go by the name the store masked (`mask_field_name`), never by their key. Items the server would reject or
 * treat as stale are left out, so the preview equals what is sent. `items` may be empty, in which case there is nothing
 * to report.
 */
export function build_report(issues: Schema_Issue[], root?: Root_Schema): Report_Request {
  return build_report_details(issues, root).report;
}

/** build_report, plus the number of accepted items left out by the caps. The consent dialog shows that number. */
export function build_report_details(issues: Schema_Issue[], root?: Root_Schema): Built_Report {
  const schema_fp = schema_fingerprint(root);
  const mapped = [...map_direct_issues(issues), ...map_new_content(issues)];
  const accepted = dedupe_items(mapped).filter(
    (item) => Report_Item_Schema.safeParse(item).success && check_report_item(item, schema_fp, root) === "valid",
  );
  const items = sort_items(collapse_unrecognised_export(accepted));
  const report = cap_report({ v: REPORT_VERSION, schema_fp, truncated: false, items });
  return { report, omitted_count: report.truncated ? items.length - report.items.length : 0 };
}

/**
 * A subsection found elsewhere is sent as one "missing, but found under ..." line instead of also as missing. The
 * key it was found under is named only when the app knows it.
 */
function map_direct_issues(issues: Schema_Issue[]): Report_Item[] {
  const items: Report_Item[] = [];
  const moved = new Set<string>();
  for (const issue of issues) {
    const [subsection] = issue.path;
    if (issue.kind !== "found_elsewhere" || !is_section_name(issue.section) || subsection === undefined) continue;
    const found_in =
      issue.found_in === null
        ? "top_level"
        : FOUND_IN_VALUES.includes(issue.found_in)
          ? issue.found_in
          : "unrecognised_section";
    const shape = issue.shape && { shape: issue.shape };
    const { section, fits, loss } = issue;
    items.push({ kind: "found_elsewhere", section, path: [subsection], found_in, fits, loss, ...shape });
    moved.add(JSON.stringify([issue.section, subsection]));
  }

  for (const issue of issues) {
    if (!is_section_name(issue.section)) continue;
    const is_moved = issue.path.length === 1 && moved.has(JSON.stringify([issue.section, issue.path[0]]));
    if (issue.kind === "invalid_subsection" && issue.received === "undefined" && is_moved) continue;

    const is_missing = issue.kind === "missing_section" || (issue.kind === "invalid_subsection" && !issue.path.length);
    if (is_missing) {
      const { section, received, loss } = issue;
      if (received !== "object") items.push({ kind: "missing_section", section, received, loss });
    } else if (issue.kind === "invalid_subsection" && issue.path.length <= MAX_PATH_SEGMENTS) {
      const { section, path, received, loss, share, shape } = issue;
      items.push({
        kind: "invalid_subsection",
        section,
        path,
        received,
        loss,
        ...(share && { share }),
        ...(shape && { shape }),
      });
    }
  }
  return items;
}

/** Keys that go by the same name in the same place are one item, with their shapes merged. */
function map_new_content(issues: Schema_Issue[]): Report_Item[] {
  const items = new Map<string, Report_Item>();

  for (const issue of issues) {
    if (issue.kind === "undescribed" && is_section_name(issue.section)) {
      const { kind, section, path, shape } = issue;
      items.set(JSON.stringify([kind, section, path]), { kind, section, path, shape });
    }
    if (issue.kind !== "unknown_key") continue;

    const item = to_unknown_item(issue);
    if (!item) continue;
    const key = get_envelope_key(item);
    const existing = items.get(key);
    if (existing && "count" in existing && existing.shape) {
      existing.count = to_count_bucket(existing.count + issue.count);
      existing.shape = limit_shape(merge_shapes(existing.shape, issue.shape));
    } else {
      items.set(key, item);
    }
  }
  return [...items.values()];
}

function to_unknown_item(issue: Extract<Schema_Issue, { kind: "unknown_key" }>) {
  const { section, path, name, shape, under } = issue;
  const count = to_count_bucket(issue.count);
  if (!is_section_name(section)) {
    return path.length ? null : { kind: "unknown_section" as const, count, name, shape };
  }
  return {
    kind: "unknown_key" as const,
    section,
    path: path.slice(0, -1),
    ...(under && { under }),
    count,
    name,
    shape,
  };
}

function to_count_bucket(count: number): Unknown_Count {
  return Math.min(count, MAX_UNKNOWN_COUNT) as Unknown_Count;
}

function collapse_unrecognised_export(items: Report_Item[]): Report_Item[] {
  const missing_count = items.filter((item) => item.kind === "missing_section").length;
  if (missing_count <= MAX_MISSING_SECTIONS) return items;

  const found_count = SECTION_NAMES.length - missing_count;
  return [{ kind: "unrecognised_export", sections_found: found_count === 0 ? "0" : "1-5" }];
}

function dedupe_items(items: Report_Item[]): Report_Item[] {
  const by_key = new Map<string, Report_Item>();
  for (const item of items) {
    const key = get_envelope_key(item);
    if (!by_key.has(key)) by_key.set(key, item);
  }
  return [...by_key.values()];
}

function sort_items(items: Report_Item[]): Report_Item[] {
  return [...items].sort(
    (a, b) =>
      get_section_index(a) - get_section_index(b) ||
      compare_paths(get_path(a), get_path(b)) ||
      KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
      compare_text(get_envelope_key(a), get_envelope_key(b)),
  );
}

function cap_report(report: Report_Request): Report_Request {
  let items = report.items;
  while (
    items.length > MAX_REPORT_ITEMS ||
    (items.length && get_byte_length({ ...report, truncated: true, items }) > MAX_REPORT_BYTES)
  ) {
    items = drop_least_important(items);
  }
  if (!is_valid_envelope(items)) return { ...report, truncated: false, items: [] };
  return { ...report, truncated: items.length < report.items.length, items };
}

/** New content goes first, then differences that cost the app nothing. */
function drop_least_important(items: Report_Item[]): Report_Item[] {
  const last_new = items.findLastIndex(is_new_content);
  const last_harmless = items.findLastIndex((item) => get_item_loss(item) === "none");
  const index = [last_new, last_harmless, items.length - 1].find((candidate) => candidate !== -1) ?? 0;
  return items.toSpliced(index, 1);
}

function is_section_name(value: string): value is Section_Name {
  return (SECTION_NAMES as string[]).includes(value);
}

function get_section_index(item: Report_Item): number {
  return "section" in item ? SECTION_NAMES.indexOf(item.section) : SECTION_NAMES.length;
}

function get_path(item: Report_Item): string[] {
  return "path" in item ? item.path : [];
}

function compare_paths(a: string[], b: string[]): number {
  for (const [index, segment] of a.entries()) {
    const other = b[index];
    if (other === undefined) break;
    const result = compare_text(segment, other);
    if (result) return result;
  }
  return a.length - b.length;
}

function compare_text(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function get_byte_length(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}
