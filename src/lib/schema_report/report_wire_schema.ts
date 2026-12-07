import { z } from "zod";
import { MAX_FIELD_NAME_LENGTH } from "@/stores/field_names";
import type { Field_Shape } from "@/stores/field_shape";
import type { Loss } from "@/stores/schema_drift";
import {
  FOUND_IN_VALUES,
  JSON_TYPES,
  MAX_MISSING_SECTIONS,
  MAX_PATH_SEGMENTS,
  MAX_REPORT_ITEMS,
  MAX_SEGMENT_LENGTH,
  NEW_FIELD_NAME_PATTERN,
  REPORT_VERSION,
  SECTION_NAMES,
  SEGMENT_PATTERN,
} from "./report_constants";

export const Json_Type_Schema = z.enum(JSON_TYPES);
export const Missing_Section_Received_Schema = Json_Type_Schema.exclude(["object"]);
export const Section_Name_Schema = z.enum(SECTION_NAMES);
export const Segment_Schema = z.string().min(1).max(MAX_SEGMENT_LENGTH).regex(SEGMENT_PATTERN);
export const Unknown_Count_Schema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);
export const Sections_Found_Schema = z.enum(["0", "1-5"]);
export const Found_In_Schema = z.enum(FOUND_IN_VALUES);
export const Item_Share_Schema = z.enum(["every", "some"]);
export const Loss_Schema = z.enum(["all", "some", "none"]);
export const New_Field_Name_Schema = z.string().min(1).max(MAX_FIELD_NAME_LENGTH).regex(NEW_FIELD_NAME_PATTERN);

/** Checks only the form; `check_report_item` checks size and that names are made of known export terms. */
export const Field_Shape_Schema: z.ZodType<Field_Shape> = z.lazy(() =>
  z.strictObject({
    types: z.array(Json_Type_Schema).min(1).max(JSON_TYPES.length),
    fields: z.record(New_Field_Name_Schema, Field_Shape_Schema).optional(),
    items: Field_Shape_Schema.optional(),
    cut: z.literal(true).optional(),
  }),
);

/** What is known about a new field or section. Optional because reports from before they were named only count them. */
export const New_Field_Fields = { name: New_Field_Name_Schema.optional(), shape: Field_Shape_Schema.optional() };

/**
 * One value-free finding. Paths exclude the section and use "[]" for array positions and "*" for record positions.
 * `unknown_key` is a field the schema doesn't have, below the field at `path`, and `unknown_section` a top-level key
 * the app doesn't know. Both carry the name, where words that aren't known export terms are "?", how many keys of one
 * object go by that name (4 means 4 or more) and the field names and types inside. `undescribed` is content of a known
 * field the schema accepts without describing it. `found_elsewhere` says a subsection missing from its place was found
 * under another top-level key (named only when the app knows it) and whether it still matches its schema.
 * `loss` is how much of the section or subsection the app couldn't show because of it. Reports from before the app could
 * read a subsection in part don't have it: there it was always all.
 */
export const Report_Item_Schema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("missing_section"),
    section: Section_Name_Schema,
    received: Missing_Section_Received_Schema,
    loss: Loss_Schema.optional(),
  }),
  z.strictObject({
    kind: z.literal("invalid_subsection"),
    section: Section_Name_Schema,
    path: z.array(Segment_Schema).min(1).max(MAX_PATH_SEGMENTS),
    received: Json_Type_Schema,
    loss: Loss_Schema.optional(),
    share: Item_Share_Schema.optional(),
    shape: Field_Shape_Schema.optional(),
  }),
  z.strictObject({
    kind: z.literal("found_elsewhere"),
    section: Section_Name_Schema,
    path: z.tuple([Segment_Schema]),
    found_in: Found_In_Schema,
    fits: z.boolean(),
    loss: Loss_Schema.optional(),
    shape: Field_Shape_Schema.optional(),
  }),
  z.strictObject({
    kind: z.literal("unknown_key"),
    section: Section_Name_Schema,
    path: z.array(Segment_Schema).max(MAX_PATH_SEGMENTS),
    under: Found_In_Schema.optional(),
    count: Unknown_Count_Schema,
    ...New_Field_Fields,
  }),
  z.strictObject({
    kind: z.literal("undescribed"),
    section: Section_Name_Schema,
    path: z.array(Segment_Schema).min(1).max(MAX_PATH_SEGMENTS),
    shape: Field_Shape_Schema,
  }),
  z.strictObject({
    kind: z.literal("unknown_section"),
    count: Unknown_Count_Schema,
    ...New_Field_Fields,
  }),
  z.strictObject({
    kind: z.literal("unrecognised_export"),
    sections_found: Sections_Found_Schema,
  }),
]);

export const Report_Request_Schema = z.strictObject({
  v: z.literal(REPORT_VERSION),
  schema_fp: z.string().regex(/^[0-9a-f]{16}$/),
  truncated: z.boolean(),
  items: z.array(Report_Item_Schema).min(1).max(MAX_REPORT_ITEMS),
});

export type Report_Item = z.infer<typeof Report_Item_Schema>;
export type Unknown_Count = z.infer<typeof Unknown_Count_Schema>;
export type Report_Item_Kind = Report_Item["kind"];
export type Report_Request = z.infer<typeof Report_Request_Schema>;

/** An issue a report went into. `sections` are the slugs it covers; `section`, the first of them, is for older tabs. */
export type Report_Issue_Link = { section: string; sections: string[]; url: string };

export type Report_Would_Create = {
  section: string;
  sections: string[];
  action: "create";
  title: string;
  body: string;
};

export type Report_Error_Code =
  "bad_request" | "forbidden" | "too_large" | "unsupported_media_type" | "invalid_report" | "busy" | "unavailable";

/**
 * Response contract of POST /api/schema-report. Sections are slugs such as "your-activity". `unfiled` counts the
 * report's lines that went into no issue this time (the per-request write budget or the create limits).
 */
export type Report_Response =
  | { result: "filed" | "already_known"; issues: Report_Issue_Link[]; unfiled: number }
  | { result: "already_fixed" }
  | { result: "dry_run"; would: Report_Would_Create[] }
  | { error: Report_Error_Code; retry_after?: number };

/** How much of a section or subsection the app couldn't show because of an item or issue row. */
export function get_item_loss(item: { kind: Report_Item_Kind; loss?: Loss }): Loss {
  if (item.kind === "unrecognised_export") return "all";
  return is_new_content(item) ? "none" : (item.loss ?? "all");
}

/** New content the app ignores, as opposed to a part of the export that differs from the schema. */
export function is_new_content(item: { kind: Report_Item_Kind }): boolean {
  return item.kind === "unknown_key" || item.kind === "undescribed" || item.kind === "unknown_section";
}

/**
 * Envelope rules applied after the Zod parse. Returns false when the report as a whole is malformed:
 * too many missing sections, an `unrecognised_export` that is not alone, duplicate items (a section can be missing
 * only once), or more than one item for the same new field or section.
 */
export function is_valid_envelope(items: Report_Item[]): boolean {
  const missing_count = items.filter((item) => item.kind === "missing_section").length;
  if (missing_count > MAX_MISSING_SECTIONS) return false;

  if (items.some((item) => item.kind === "unrecognised_export") && items.length !== 1) return false;

  const seen = new Set<string>();
  for (const item of items) {
    const key = get_envelope_key(item);
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

export function get_envelope_key(item: Report_Item): string {
  switch (item.kind) {
    case "missing_section":
      return JSON.stringify([item.kind, item.section]);
    case "invalid_subsection":
      return JSON.stringify([item.kind, item.section, item.path, item.received]);
    case "found_elsewhere":
    case "undescribed":
      return JSON.stringify([item.kind, item.section, item.path]);
    case "unknown_key":
      return JSON.stringify([item.kind, item.section, item.path, item.under, item.name]);
    case "unknown_section":
      return JSON.stringify([item.kind, item.name]);
    case "unrecognised_export":
      return JSON.stringify([item.kind, item.sections_found]);
  }
}
