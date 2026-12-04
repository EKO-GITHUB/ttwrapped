import { MAX_UNKNOWN_COUNT, SECTION_NAMES } from "./report_constants";
import type { Report_Item } from "./report_wire_schema";
import { describe_expected, resolve_path } from "./schema_walker";

/**
 * The exact text of one report row, used both in the consent dialog and inside the GitHub issue body.
 * Built only from schema keys, "[]", "*", type names and counts. `expected` overrides the description derived
 * from the current schema (the issue body keeps the description recorded when the row was first seen).
 */
export function render_row(item: Report_Item, expected?: string): string {
  switch (item.kind) {
    case "missing_section":
      return item.received === "undefined"
        ? `${item.section}: section missing`
        : `${item.section}: section missing (got ${item.received})`;
    case "invalid_subsection":
      return `${format_location(item.section, item.path)}: expected ${format_expected(expected ?? derive_expected(item))}, got ${format_type_name(item.received)}`;
    case "found_elsewhere":
      return `${format_location(item.section, item.path)}: missing, but found ${format_found_in(item.found_in)} (${item.fits ? "format matches" : "format differs"})`;
    case "unknown_key":
      return `${format_location(item.section, item.path)}: ${format_count(item.count)} unrecognised ${item.count === 1 ? "field" : "fields"}`;
    case "unknown_section":
      return `Top level: ${format_count(item.count)} unrecognised ${item.count === 1 ? "section" : "sections"}`;
    case "unrecognised_export":
      return `Export layout not recognised: ${item.sections_found} of ${SECTION_NAMES.length} sections found`;
  }
}

function derive_expected(item: Extract<Report_Item, { kind: "invalid_subsection" }>): string {
  const node = resolve_path(item.section, item.path);
  return node ? describe_expected(node) : "unknown";
}

function format_found_in(found_in: string): string {
  if (found_in === "top_level") return "at the top level";
  if (found_in === "unrecognised_section") return "under an unrecognised top-level section";
  return `under ${found_in}`;
}

function format_location(section: string, path: string[]): string {
  return [section, ...path].join(" > ");
}

function format_expected(expected: string): string {
  return expected.split(" | ").map(format_type_name).join(" | ");
}

function format_type_name(type: string): string {
  return type === "undefined" ? "missing" : type;
}

function format_count(count: number): string {
  return count >= MAX_UNKNOWN_COUNT ? `${MAX_UNKNOWN_COUNT} or more` : String(count);
}
