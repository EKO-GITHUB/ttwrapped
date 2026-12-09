import { newer_layout_owners } from "@/stores/constants";
import type { Json_Type_Name } from "@/stores/json_types";
import type { Section_Name } from "@/stores/schema_drift";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";

/** The 11 top-level export sections, in schema key order. Published verbatim, so they double as the wire enum. */
export const SECTION_NAMES = Object.keys(TikTok_Data_Schema.shape) as [Section_Name, ...Section_Name[]];

/**
 * Where a report may say a moved subsection was found: a top-level key either export layout uses (published
 * verbatim), any other top-level key (never named), or the top level itself.
 */
export const FOUND_IN_VALUES = [
  ...SECTION_NAMES,
  ...Object.keys(newer_layout_owners),
  "unrecognised_section",
  "top_level",
] as [string, ...string[]];

export const JSON_TYPES = [
  "string",
  "number",
  "boolean",
  "null",
  "array",
  "object",
  "undefined",
] as const satisfies readonly Json_Type_Name[];

/** The words new fields may be named with (`EXPORT_TERMS`), linked from every text that mentions the list. */
export const WORD_LIST_URL = "https://github.com/EKO-GITHUB/ttwrapped/blob/main/src/stores/field_names.ts";

export const REPORT_VERSION = 1;
/** Bump whenever the client-side mapping in build_report changes, so old tabs' items about new content become stale. */
export const REPORT_LOGIC_VERSION = 4;

export const EXPORT_LAYOUT_SLUG = "export-layout";

export const MAX_REPORT_BYTES = 16384;
export const MAX_REPORT_ITEMS = 50;
export const MAX_PATH_SEGMENTS = 8;
export const MAX_SEGMENT_LENGTH = 96;
export const MAX_MISSING_SECTIONS = 5;
export const MAX_UNKNOWN_COUNT = 4;

/** A path segment on the wire: an array position, a record position, or a field name with a publishable charset. */
export const SEGMENT_PATTERN = /^(\[\]|\*|[A-Za-z0-9][A-Za-z0-9 _-]*:?)$/;
/** Every key in TikTok_Data_Schema must match this, because schema keys are published verbatim. */
export const SCHEMA_KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 _-]*:?$/;
/** A new field's name on the wire: "*" for keys that look like data, else words, with "?" for those left out. */
export const NEW_FIELD_NAME_PATTERN = /^(\*|[A-Za-z?][A-Za-z? _-]*:?)$/;

/** Issue slugs in processing order: the 11 sections, then the export layout pseudo-section. */
export const ISSUE_SLUGS: readonly string[] = [...SECTION_NAMES.map(section_slug), EXPORT_LAYOUT_SLUG];

/** "Your Activity" -> "your-activity", "Tiktok Live" -> "tiktok-live". */
export function section_slug(section: Section_Name): string {
  return section.toLowerCase().replace(/ /g, "-");
}

export function section_from_slug(slug: string): Section_Name | null {
  return SECTION_NAMES.find((section) => section_slug(section) === slug) ?? null;
}
