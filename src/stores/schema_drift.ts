import { z } from "zod";
import { TikTok_Data } from "@/types/TikTok_Data_Schema";
import { mask_field_name } from "./field_names";
import { DATA_KEY, Field_Shape, describe_shape, limit_shape, merge_shapes } from "./field_shape";
import { Json_Type_Name, get_json_type_name, is_plain_object, sample_items } from "./json_types";
import { Zod_Def, get_def } from "./read_value";

export type Section_Name = keyof TikTok_Data;

export type Subsection_Ref = {
  [S in Section_Name]: { section: S; subsection: keyof TikTok_Data[S] & string };
}[Section_Name];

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
 * `unknown_key` is a key the schema doesn't have. `path` ends in the key for local output only; `name` is how a report may
 * name it (see `mask_field_name`), `count` how many keys of one object share that name, and `under` the top-level key it
 * is directly under when that isn't its section. `undescribed` is content the schema accepts without describing it,
 * because it was empty in every export seen so far.
 *
 * `share` says whether every item of the lists and maps on the path is affected or only some: a field missing in every
 * item was renamed or dropped, one missing in some is optional.
 *
 * `loss` is how much of the section or subsection the app can't show because of the issue: nothing at all is shown
 * ("all"), some entries or fields are missing ("some"), or it doesn't matter to what the app shows ("none").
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
  | { kind: "missing_section"; loss: Loss }
  | { kind: "empty_subsection" }
  | { kind: "invalid_subsection"; loss: Loss; share?: Item_Share; shape?: Field_Shape }
  | { kind: "unknown_key"; name: string; count: number; shape: Field_Shape; under?: string }
  | { kind: "undescribed"; shape: Field_Shape }
  | { kind: "found_elsewhere"; loss: Loss; found_in: string | null; fits: boolean; shape?: Field_Shape }
);

export type Loss = "all" | "some" | "none";

export type Item_Share = "every" | "some";

export type Issue_Collector = Map<string, Schema_Issue>;

type Unknown_Key = Omit<Extract<Schema_Issue, { kind: "unknown_key" }>, "section" | "path" | "under"> & { key: string };

type Mismatch_Group = {
  path: string[];
  node: z.core.$ZodType | null;
  received: Json_Type_Name;
  count: number;
  samples: unknown[];
};

type New_Content_Handlers = {
  on_unknown_keys: (path: string[], container: Record<string, unknown>, keys: string[]) => void;
  on_undescribed: (path: string[], content: unknown) => void;
};

export const MAX_SCHEMA_ISSUES = 200;
const MAX_MERGED_SHAPES = 50;
const MAX_NAMED_UNKNOWN_KEYS = 20;
const FIELD_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9 _-]{0,79}$/;

/** Adds an issue once. New content found again (in another list item) is merged, so its shape covers every item. */
export function add_issue(collector: Issue_Collector, issue: Schema_Issue) {
  const identity =
    issue.kind === "unknown_key"
      ? [issue.name, issue.under ?? ""]
      : issue.kind === "invalid_subsection"
        ? [issue.received]
        : [];
  const key = JSON.stringify([issue.kind, issue.section, issue.path, identity]);
  const existing = collector.get(key);

  if (!existing) {
    collector.set(key, issue);
  } else if (existing.kind === "unknown_key" && issue.kind === "unknown_key") {
    const shape = merge_shapes(existing.shape, issue.shape);
    collector.set(key, { ...existing, shape, count: Math.max(existing.count, issue.count) });
  } else if (existing.kind === "undescribed" && issue.kind === "undescribed") {
    collector.set(key, { ...existing, shape: merge_shapes(existing.shape, issue.shape) });
  }
}

/** Caps the list while keeping every empty subsection and at least one issue per section/subsection with a loss. */
export function finalize_issues(collector: Issue_Collector): Schema_Issue[] {
  const issues = [...collector.values()].map((issue) =>
    "shape" in issue && issue.shape ? { ...issue, shape: limit_shape(issue.shape) } : issue,
  );
  if (issues.length <= MAX_SCHEMA_ISSUES) return issues;

  const seen_areas = new Set<string>();
  const is_always_kept = issues.map((issue) => {
    if (issue.kind === "empty_subsection") return true;
    if (get_issue_loss(issue) === "none") return false;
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
  get_loss: (path: string[]) => Loss,
): Schema_Issue[] {
  const groups = new Map<string, Mismatch_Group>();
  for (const zod_issue of zod_issues) {
    const { path, schema: node, value: found } = follow_path(schema, value, zod_issue.path);
    const received = get_json_type_name(found);
    const key = JSON.stringify([path, received]);
    const group = groups.get(key) ?? { path, node, received, count: 0, samples: [] };
    group.count++;
    if ((received === "object" || received === "array") && group.samples.length < MAX_MERGED_SHAPES) {
      group.samples.push(found);
    }
    groups.set(key, group);
  }

  return [...groups.values()].map(({ path, node, received, count, samples }) => {
    const item_count = count_items(value, path);
    return {
      section,
      kind: "invalid_subsection",
      path: [subsection, ...path],
      expected: node ? get_expected_types(node) : [],
      received,
      loss: get_loss(path),
      ...(item_count !== null && { share: count >= item_count ? "every" : "some" }),
      ...(samples.length && { shape: samples.map((sample) => describe_shape(sample)).reduce(merge_shapes) }),
    };
  });
}

/** Keys the schema doesn't have and content it doesn't describe, anywhere in a subsection. */
export function find_new_content(
  section: string,
  subsection: string,
  schema: z.core.$ZodType,
  value: unknown,
): Schema_Issue[] {
  const issues: Schema_Issue[] = [];
  walk_new_content(schema, value, [subsection], {
    on_unknown_keys: (path, container, keys) =>
      issues.push(
        ...describe_unknown_keys(container, keys).map(({ key, ...found }) => ({
          ...found,
          section,
          path: [...path, key],
        })),
      ),
    on_undescribed: (path, content) =>
      issues.push({
        section,
        kind: "undescribed",
        path,
        expected: [],
        received: get_json_type_name(content),
        shape: describe_shape(content),
      }),
  });
  return issues;
}

/**
 * One entry per name the unknown keys of an object go by, in local output (`key`) and in reports (`name`). An object
 * with more than `MAX_NAMED_UNKNOWN_KEYS` unknown keys is keyed by data, so none of them is named.
 */
export function describe_unknown_keys(container: Record<string, unknown>, keys: string[]): Unknown_Key[] {
  const found = new Map<string, Unknown_Key>();
  name_unknown_keys(keys).forEach((key, index) => {
    const raw_key = keys[index]!;
    const name = keys.length > MAX_NAMED_UNKNOWN_KEYS ? DATA_KEY : mask_field_name(raw_key);
    const shape = describe_shape(container[raw_key]);
    const id = JSON.stringify([key, name]);
    const existing = found.get(id);
    found.set(id, {
      kind: "unknown_key",
      key,
      name,
      count: (existing?.count ?? 0) + 1,
      expected: ["undefined"],
      received: existing?.received ?? get_json_type_name(container[raw_key]),
      shape: existing ? merge_shapes(existing.shape, shape) : shape,
    });
  });
  return [...found.values()];
}

export function name_unknown_keys(keys: string[]): string[] {
  if (keys.length > MAX_NAMED_UNKNOWN_KEYS) return keys.map(() => "*");
  return keys.map((key) => (FIELD_NAME_PATTERN.test(key) ? key : "*"));
}

export function is_empty_object(value: unknown): boolean {
  return is_plain_object(value) && Object.keys(value).length === 0;
}

/** True when the app has nothing of the subsection: it was unreadable or empty, or its whole section is missing. */
export function did_subsection_fall_back(issues: Schema_Issue[], ref: Subsection_Ref): boolean {
  return issues.some(
    (issue) =>
      issue.section === ref.section &&
      (issue.kind === "empty_subsection" || get_issue_loss(issue) === "all") &&
      (issue.kind === "missing_section" || issue.path[0] === ref.subsection),
  );
}

/** True when the export has the subsection as `{}`, or not at all in a format that can go without it. Nothing is lost then. */
export function is_not_exported(issues: Schema_Issue[], ref: Subsection_Ref): boolean {
  return issues.some(
    (issue) => issue.kind === "empty_subsection" && issue.section === ref.section && issue.path[0] === ref.subsection,
  );
}

/** Human-readable names of the parts with the given loss, e.g. "Your Activity › Like List". */
export function get_areas_with_loss(issues: Schema_Issue[], loss: Exclude<Loss, "none">): string[] {
  const areas = issues.filter((issue) => get_issue_loss(issue) === loss).map(get_area_label);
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

/** Whether everything the app can't show at all is missing from the file, as when somebody asked TikTok for some data only. */
export function are_lost_parts_absent(issues: Schema_Issue[]): boolean {
  const lost = issues.filter((issue) => get_issue_loss(issue) === "all");
  return (
    lost.length > 0 &&
    lost.every(
      (issue) =>
        issue.kind === "missing_section" ||
        (issue.kind === "invalid_subsection" && issue.path.length === 1 && issue.received === "undefined"),
    )
  );
}

export function get_issue_loss(issue: Schema_Issue): Loss {
  return "loss" in issue ? issue.loss : "none";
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

/** How many items a path through lists or maps ("[]", "*") could be wrong in; null when it has none. */
function count_items(root: unknown, path: string[]): number | null {
  const last_item_index = Math.max(path.lastIndexOf("[]"), path.lastIndexOf(DATA_KEY));
  if (last_item_index === -1) return null;

  const step = (values: unknown[], segment: string): unknown[] => {
    if (segment === "[]") return values.flatMap((value) => (Array.isArray(value) ? value : []));
    if (segment === DATA_KEY) return values.flatMap((value) => (is_plain_object(value) ? Object.values(value) : []));
    return values.flatMap((value) => (is_plain_object(value) && Object.hasOwn(value, segment) ? [value[segment]] : []));
  };
  const is_item_itself = last_item_index === path.length - 1;
  const values = (is_item_itself ? path : path.slice(0, -1)).reduce<unknown[]>(step, [root]);
  return is_item_itself ? values.length : values.filter(is_plain_object).length;
}

function walk_new_content(schema: z.core.$ZodType, value: unknown, path: string[], handlers: New_Content_Handlers) {
  const def = get_def(unwrap(schema));

  if (def.type === "object" && is_plain_object(value)) {
    const unknown_keys = Object.keys(value).filter((key) => !Object.hasOwn(def.shape, key));
    if (unknown_keys.length) handlers.on_unknown_keys(path, value, unknown_keys);

    for (const [key, child] of Object.entries(def.shape)) {
      if (Object.hasOwn(value, key)) walk_new_content(child, value[key], [...path, key], handlers);
    }
  } else if (def.type === "array" && Array.isArray(value)) {
    if (is_unknown(def.element)) {
      if (value.length) handlers.on_undescribed(path, value);
      return;
    }
    for (const item of sample_items(value)) walk_new_content(def.element, item, [...path, "[]"], handlers);
  } else if (def.type === "record" && is_plain_object(value)) {
    const items = Object.values(value);
    if (is_unknown(def.valueType)) {
      if (items.length) handlers.on_undescribed(path, value);
      return;
    }
    for (const item of sample_items(items)) walk_new_content(def.valueType, item, [...path, DATA_KEY], handlers);
  } else if (def.type === "union") {
    const received = get_json_type_name(value);
    const option = def.options.find((candidate) => get_expected_types(candidate).includes(received));
    if (option) walk_new_content(option, value, path, handlers);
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

function is_unknown(schema: z.core.$ZodType): boolean {
  return get_def(unwrap(schema)).type === "unknown";
}

function read_child(value: unknown, segment: PropertyKey): unknown {
  if (typeof value !== "object" || value === null || typeof segment === "symbol") return undefined;
  return (value as Record<string | number, unknown>)[segment];
}
