import { z } from "zod";
import { TikTok_Data } from "@/types/TikTok_Data_Schema";

export type Section_Name = keyof TikTok_Data;

export type Subsection_Ref = {
  [S in Section_Name]: { section: S; subsection: keyof TikTok_Data[S] & string };
}[Section_Name];

export type Json_Type_Name = "string" | "number" | "boolean" | "null" | "array" | "object" | "undefined";

export type Schema_Issue_Kind = Schema_Issue["kind"];

/**
 * One way an export differs from the schema. Holds no user data: `path` is normalized (array index -> "[]",
 * record key -> "*", unknown keys that do not look like field names -> "*") and only type names are kept.
 * `section` is the export's top-level key; for an unknown top-level key it is that key and `path` is empty.
 *
 * `found_elsewhere` adds to a missing subsection (`path` is `[subsection]`) that it was found under another top-level
 * key: `found_in` is that key, named like an unknown key, or null when the subsection is a top-level key itself.
 * `received` is the type found there and `fits` whether it still matches the subsection's schema.
 *
 * `empty_subsection` (`path` is `[subsection]`) is not drift: TikTok writes `{}` for a subsection it has nothing to
 * export for. It is read as empty and skips the slides that read it, but is never shown as unreadable or reported.
 */
export type Schema_Issue = {
  section: string;
  path: string[];
  expected: Json_Type_Name[];
  received: Json_Type_Name;
} & (
  | { kind: "missing_section" | "invalid_subsection" | "empty_subsection" | "unknown_key" }
  | { kind: "found_elsewhere"; found_in: string | null; fits: boolean }
);

export type Issue_Collector = Map<string, Schema_Issue>;

type Zod_Def = z.core.$ZodTypes["_zod"]["def"];

export const MAX_SCHEMA_ISSUES = 200;
const MAX_SAMPLED_ITEMS = 200;
const MAX_NAMED_UNKNOWN_KEYS = 20;
const FIELD_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9 _-]{0,79}$/;

export function add_issue(collector: Issue_Collector, issue: Schema_Issue) {
  const key = [issue.kind, issue.section, ...issue.path].join("\u0000");
  if (!collector.has(key)) collector.set(key, issue);
}

/** Caps the list while keeping every empty subsection and at least one issue per unreadable section/subsection. */
export function finalize_issues(collector: Issue_Collector): Schema_Issue[] {
  const issues = [...collector.values()];
  if (issues.length <= MAX_SCHEMA_ISSUES) return issues;

  const seen_areas = new Set<string>();
  const is_always_kept = issues.map((issue) => {
    if (issue.kind === "empty_subsection") return true;
    if (!is_unreadable_issue(issue)) return false;
    const area = get_area_label(issue);
    if (seen_areas.has(area)) return false;
    seen_areas.add(area);
    return true;
  });

  let remaining = MAX_SCHEMA_ISSUES - is_always_kept.filter(Boolean).length;
  const kept: Schema_Issue[] = [];
  issues.forEach((issue, index) => {
    if (is_always_kept[index]) {
      kept.push(issue);
    } else if (remaining > 0) {
      kept.push(issue);
      remaining--;
    }
  });
  return kept;
}

export function describe_zod_issues(
  section: string,
  subsection: string,
  schema: z.core.$ZodType,
  value: unknown,
  zod_issues: z.core.$ZodIssue[],
): Schema_Issue[] {
  return zod_issues.map((zod_issue) => {
    const target = follow_path(schema, value, zod_issue.path);
    return {
      section,
      kind: "invalid_subsection",
      path: [subsection, ...target.path],
      expected: target.schema ? get_expected_types(target.schema) : [],
      received: get_json_type_name(target.value),
    };
  });
}

export function find_unknown_keys(section: string, schema: z.core.$ZodType, value: unknown): Schema_Issue[] {
  const issues: Schema_Issue[] = [];
  walk_unknown_keys(schema, value, [], (path, received) =>
    issues.push({ section, kind: "unknown_key", path, expected: ["undefined"], received }),
  );
  return issues;
}

export function name_unknown_keys(keys: string[]): string[] {
  if (keys.length > MAX_NAMED_UNKNOWN_KEYS) return keys.map(() => "*");
  return keys.map((key) => (FIELD_NAME_PATTERN.test(key) ? key : "*"));
}

export function build_empty_value(schema: z.core.$ZodType): unknown {
  const def = get_def(schema);
  switch (def.type) {
    case "object":
      return Object.fromEntries(Object.entries(def.shape).map(([key, child]) => [key, build_empty_value(child)]));
    case "array":
      return [];
    case "record":
      return {};
    case "string":
      return "";
    case "number":
      return 0;
    case "boolean":
      return false;
    case "optional":
      return undefined;
    case "union": {
      const [first_option] = def.options;
      return first_option ? build_empty_value(first_option) : null;
    }
    default:
      return null;
  }
}

export function get_json_type_name(value: unknown): Json_Type_Name {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  const type = typeof value;
  if (type === "string" || type === "number" || type === "boolean" || type === "undefined") return type;
  if (type === "bigint") return "number";
  return "object";
}

export function is_plain_object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function is_empty_object(value: unknown): boolean {
  return is_plain_object(value) && Object.keys(value).length === 0;
}

/** True when the subsection was replaced by an empty fallback (unreadable or empty), or its whole section is missing. */
export function did_subsection_fall_back(issues: Schema_Issue[], ref: Subsection_Ref): boolean {
  return issues.some(
    (issue) =>
      issue.section === ref.section &&
      (issue.kind === "missing_section" ||
        ((issue.kind === "invalid_subsection" || issue.kind === "empty_subsection") &&
          issue.path[0] === ref.subsection)),
  );
}

/** Human-readable names of the parts that could not be read, e.g. "Your Activity › Favorite Sounds". */
export function get_affected_areas(issues: Schema_Issue[]): string[] {
  const areas = issues.filter(is_unreadable_issue).map(get_area_label);
  return [...new Set(areas)];
}

/** Human-readable names of the given subsections that the export has empty, e.g. "Comment › Comments". */
export function get_empty_areas(issues: Schema_Issue[], refs: readonly Subsection_Ref[]): string[] {
  const areas = issues
    .filter(
      (issue) =>
        issue.kind === "empty_subsection" &&
        refs.some((ref) => ref.section === issue.section && ref.subsection === issue.path[0]),
    )
    .map(get_area_label);
  return [...new Set(areas)];
}

function is_unreadable_issue(issue: Schema_Issue): boolean {
  return issue.kind === "missing_section" || issue.kind === "invalid_subsection";
}

function get_area_label(issue: Schema_Issue): string {
  return issue.kind === "missing_section" ? issue.section : `${issue.section} › ${issue.path[0]}`;
}

function follow_path(schema: z.core.$ZodType, value: unknown, raw_path: PropertyKey[]) {
  let node: z.core.$ZodType | null = schema;
  let current = value;
  const path: string[] = [];

  for (const segment of raw_path) {
    const def: Zod_Def | null = node ? get_def(unwrap(node)) : null;
    if (def?.type === "object" && typeof segment === "string" && Object.hasOwn(def.shape, segment)) {
      path.push(segment);
      node = def.shape[segment] ?? null;
    } else if (def?.type === "array") {
      path.push("[]");
      node = def.element;
    } else if (def?.type === "record") {
      path.push("*");
      node = def.valueType;
    } else {
      path.push(typeof segment === "number" ? "[]" : "*");
      node = null;
    }
    current = read_child(current, segment);
  }

  return { path, schema: node, value: current };
}

function walk_unknown_keys(
  schema: z.core.$ZodType,
  value: unknown,
  path: string[],
  on_unknown_key: (path: string[], received: Json_Type_Name) => void,
) {
  const def = get_def(unwrap(schema));

  if (def.type === "object" && is_plain_object(value)) {
    const unknown_keys = Object.keys(value).filter((key) => !Object.hasOwn(def.shape, key));
    const names = name_unknown_keys(unknown_keys);
    unknown_keys.forEach((key, index) =>
      on_unknown_key([...path, names[index] ?? "*"], get_json_type_name(value[key])),
    );

    for (const [key, child] of Object.entries(def.shape)) {
      if (Object.hasOwn(value, key)) walk_unknown_keys(child, value[key], [...path, key], on_unknown_key);
    }
  } else if (def.type === "array" && Array.isArray(value)) {
    for (const item of sample_items(value)) walk_unknown_keys(def.element, item, [...path, "[]"], on_unknown_key);
  } else if (def.type === "record" && is_plain_object(value)) {
    for (const item of sample_items(Object.values(value))) {
      walk_unknown_keys(def.valueType, item, [...path, "*"], on_unknown_key);
    }
  } else if (def.type === "union") {
    const received = get_json_type_name(value);
    const option = def.options.find((candidate) => get_expected_types(candidate).includes(received));
    if (option) walk_unknown_keys(option, value, path, on_unknown_key);
  }
}

export function get_expected_types(schema: z.core.$ZodType): Json_Type_Name[] {
  const def = get_def(schema);
  switch (def.type) {
    case "string":
    case "number":
    case "boolean":
    case "null":
    case "undefined":
      return [def.type];
    case "array":
      return ["array"];
    case "object":
    case "record":
      return ["object"];
    case "nullable":
      return [...new Set([...get_expected_types(def.innerType), "null" as const])];
    case "optional":
      return [...new Set([...get_expected_types(def.innerType), "undefined" as const])];
    case "union":
      return [...new Set(def.options.flatMap(get_expected_types))];
    default:
      return [];
  }
}

function unwrap(schema: z.core.$ZodType): z.core.$ZodType {
  const def = get_def(schema);
  if (def.type === "nullable" || def.type === "optional" || def.type === "default" || def.type === "readonly") {
    return unwrap(def.innerType);
  }
  return schema;
}

function get_def(schema: z.core.$ZodType): Zod_Def {
  return (schema as z.core.$ZodTypes)._zod.def;
}

function sample_items<T>(items: T[]): T[] {
  if (items.length <= MAX_SAMPLED_ITEMS) return items;
  const step = items.length / MAX_SAMPLED_ITEMS;
  return Array.from({ length: MAX_SAMPLED_ITEMS }, (_, index) => items[Math.floor(index * step)]!);
}

function read_child(value: unknown, segment: PropertyKey): unknown {
  if (typeof value !== "object" || value === null || typeof segment === "symbol") return undefined;
  return (value as Record<string | number, unknown>)[segment];
}
