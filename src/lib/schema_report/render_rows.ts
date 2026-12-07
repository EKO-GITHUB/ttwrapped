import { DATA_KEY, type Field_Shape } from "@/stores/field_shape";
import { MAX_UNKNOWN_COUNT, SECTION_NAMES } from "./report_constants";
import type { Report_Item } from "./report_wire_schema";
import { describe_expected, resolve_path } from "./schema_walker";

const SHAPE_LINE_WIDTH = 100;
const INDENT = "  ";

/**
 * The exact text of one report row, used in the consent dialog, the GitHub issue body and `pnpm schema:check`.
 * Built only from schema keys, masked names of new fields, "[]", "*", type names and counts. `expected` overrides the
 * description derived from the current schema (the issue body keeps the one recorded when the row was first seen).
 * Contents with a structure of their own go on the lines `render_shape_lines` returns.
 */
export function render_row(item: Report_Item, expected?: string): string {
  switch (item.kind) {
    case "missing_section":
      return item.received === "undefined"
        ? `${item.section}: section missing`
        : `${item.section}: section missing (got ${item.received})`;
    case "invalid_subsection": {
      const share = item.share ? ` in ${item.share === "every" ? "every item" : "some items"}` : "";
      return `${format_location([item.section, ...item.path])}: expected ${format_expected(expected ?? derive_expected(item))}, got ${format_type_name(item.received)}${share}`;
    }
    case "found_elsewhere":
      return `${format_location([item.section, ...item.path])}: missing, but found ${format_found_in(item.found_in)} (${item.fits ? "format matches" : "format differs"})`;
    case "unknown_key": {
      const location = [item.section, ...item.path];
      if (!item.name) return `${format_location(location)}: ${format_count(item.count, "unrecognised field")}`;
      const under = item.under ? ` (under ${item.under})` : "";
      return `${format_location([...location, item.name])}${under}: ${format_new(item, "field")}`;
    }
    case "undescribed":
      return `${format_location([item.section, ...item.path])}: contents not in the schema yet`;
    case "unknown_section":
      return item.name
        ? `Top level > ${format_location([item.name])}: ${format_new(item, "section")}`
        : `Top level: ${format_count(item.count, "unrecognised section")}`;
    case "unrecognised_export":
      return `Export layout not recognised: ${item.sections_found} of ${SECTION_NAMES.length} sections found`;
  }
}

/** What a row's `loss` means, for where rows aren't already grouped by it; empty when it has none. */
export function render_loss(item: Report_Item): string {
  if (!("loss" in item) || !item.loss) return "";
  return { all: " [can't be shown]", some: " [shown in part]", none: " [app not affected]" }[item.loss];
}

/** The contents of a row's object or list, indented to go below the row. */
export function render_shape_lines(item: Report_Item): string[] {
  const shape = "shape" in item ? item.shape : undefined;
  return shape ? format_shape_lines(shape).map((line) => `${INDENT}${INDENT}${line}`) : [];
}

/** The field names and types inside an object or list, in TypeScript notation; no lines when it has none. */
export function format_shape_lines(shape: Field_Shape): string[] {
  return is_simple(shape) ? [] : format_shape(shape, SHAPE_LINE_WIDTH).split("\n");
}

function format_shape(shape: Field_Shape, width: number): string {
  const types = shape.types.filter((type) => type !== "undefined");
  const parts = types.map((type) => {
    if (type === "object") return format_fields(shape, width);
    if (type === "array") return format_items(shape, width);
    return type;
  });
  return parts.join(" | ");
}

function format_fields(shape: Field_Shape, width: number): string {
  if (shape.cut) return "{ ... }";
  const fields = Object.entries(shape.fields ?? {});
  if (!fields.length) return "{}";

  const format = (field_width: number) =>
    fields.map(([name, child]) => {
      const key = name === DATA_KEY || /^[A-Za-z_]+$/.test(name) ? name : `"${name}"`;
      return `${key}${child.types.includes("undefined") ? "?" : ""}: ${format_shape(child, field_width)}`;
    });
  const one_line = `{ ${format(Infinity).join(", ")} }`;
  if (one_line.length <= width) return one_line;
  const lines = format(width - INDENT.length).map((field) => `${INDENT}${field.replaceAll("\n", `\n${INDENT}`)},`);
  return ["{", ...lines, "}"].join("\n");
}

function format_items(shape: Field_Shape, width: number): string {
  if (shape.cut) return "[ ... ]";
  if (!shape.items) return "[]";
  const items = format_shape(shape.items, width);
  return shape.items.types.length > 1 ? `(${items})[]` : `${items}[]`;
}

function format_new(item: { count: number; shape?: Field_Shape }, noun: string): string {
  const text = item.count === 1 ? `new ${noun}` : format_count(item.count, `new ${noun}`);
  return item.shape && is_simple(item.shape) ? `${text}, ${format_shape(item.shape, Infinity)}` : text;
}

function is_simple(shape: Field_Shape): boolean {
  return !shape.fields && !shape.items;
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

/** A name that ends in a colon is quoted, so it doesn't run into the colon after the location. */
function format_location(path: string[]): string {
  return path.map((segment) => (segment.endsWith(":") ? `"${segment}"` : segment)).join(" > ");
}

function format_expected(expected: string): string {
  return expected.split(" | ").map(format_type_name).join(" | ");
}

function format_type_name(type: string): string {
  return type === "undefined" ? "missing" : type;
}

function format_count(count: number, noun: string): string {
  return `${count >= MAX_UNKNOWN_COUNT ? `${MAX_UNKNOWN_COUNT} or more` : count} ${noun}${count === 1 ? "" : "s"}`;
}
