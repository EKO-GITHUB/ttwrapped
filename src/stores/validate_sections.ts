import { z } from "zod";
import { Section_Config, newer_layout_locations, newer_layout_owners, section_configs } from "./constants";
import { describe_shape } from "./field_shape";
import { get_json_type_name, is_plain_object } from "./json_types";
import {
  Issue_Collector,
  add_issue,
  build_empty_value,
  describe_unknown_keys,
  describe_zod_issues,
  finalize_issues,
  find_new_content,
  get_expected_types,
  is_empty_object,
  name_unknown_keys,
  read_null_as_empty,
} from "./schema_drift";
import { Validated_Sections } from "./types";

type Known_Keys = Map<string, { section: string; subsections: Set<string> }>;

type Validation_Context = { root: Record<string, unknown>; known_keys: Known_Keys; collector: Issue_Collector };

/**
 * Validates a parsed TikTok export section by section, and within a section subsection by subsection.
 * A subsection is read from its own section or, in TikTok's newer layout, from where that layout keeps it
 * (`newer_layout_locations`). A subsection that does not match the schema, or that the export has empty (`{}`), is
 * replaced by an empty value of the right shape; a section is only invalid when none of it can be found. Every
 * difference is recorded in `schema_issues`, under the schema's section names; an empty subsection is recorded as
 * `empty_subsection`, which is not drift, and null where the schema has a list or map is read as an empty one.
 * Pure: no browser APIs and no store access.
 */
export function validate_sections(parsed_data: unknown): Validated_Sections {
  const collector: Issue_Collector = new Map();
  const root = is_plain_object(parsed_data) ? parsed_data : {};
  const known_keys = get_known_keys();
  const section_state: Record<string, unknown> = {};

  for (const config of section_configs) {
    const section_data = validate_section(config, { root, known_keys, collector });
    section_state[config.key] = section_data;
    section_state[`${config.key}_is_valid`] = section_data !== null;
  }

  report_unknown_keys(root, known_keys, collector);

  return {
    ...(section_state as Omit<Validated_Sections, "schema_issues">),
    schema_issues: finalize_issues(collector),
  };
}

function validate_section(config: Section_Config, context: Validation_Context): Record<string, unknown> | null {
  const { root, collector } = context;
  const subsections = Object.entries(config.schema.shape).map(([subsection, schema]) => ({
    subsection,
    schema,
    found: find_subsection(root, config.data_key, subsection),
  }));

  const own_section = root[config.data_key];
  if (!is_plain_object(own_section) && subsections.every(({ found }) => !found)) {
    add_issue(collector, {
      section: config.data_key,
      kind: "missing_section",
      path: [],
      expected: ["object"],
      received: get_json_type_name(own_section),
    });
    for (const { subsection, schema } of subsections) {
      report_found_elsewhere(context, config.data_key, subsection, schema);
    }
    return null;
  }

  const section_data: Record<string, unknown> = {};

  for (const { subsection, schema, found } of subsections) {
    const value = read_null_as_empty(schema, found?.value);
    const result = z.safeParse(schema, value);

    if (result.success) {
      section_data[subsection] = result.data;
    } else if (is_empty_object(value)) {
      section_data[subsection] = z.parse(schema, build_empty_value(schema));
      add_issue(collector, {
        section: config.data_key,
        kind: "empty_subsection",
        path: [subsection],
        expected: get_expected_types(schema),
        received: "object",
      });
    } else {
      section_data[subsection] = z.parse(schema, build_empty_value(schema));
      const issues = describe_zod_issues(config.data_key, subsection, schema, value, result.error.issues);
      issues.forEach((issue) => add_issue(collector, issue));
      if (!found) report_found_elsewhere(context, config.data_key, subsection, schema);
    }

    find_new_content(config.data_key, subsection, schema, value).forEach((issue) => add_issue(collector, issue));
  }

  return section_data;
}

/**
 * The subsection from its own section, else from where the newer layout keeps it; null when the export has neither.
 * A place where it is `{}` is used only when no other place has it with content, since TikTok writes `{}` for a
 * subsection it has nothing to export for and keeps some subsections in more than one place.
 */
function find_subsection(
  root: Record<string, unknown>,
  section: string,
  subsection: string,
): { value: unknown } | null {
  const locations: Partial<Record<string, Partial<Record<string, string[]>>>> = newer_layout_locations;
  let empty: { value: unknown } | null = null;
  for (const key of [section, ...(locations[section]?.[subsection] ?? [])]) {
    const container = root[key];
    if (!is_plain_object(container) || !Object.hasOwn(container, subsection)) continue;
    const value = container[subsection];
    if (!is_empty_object(value)) return { value };
    empty ??= { value };
  }
  return empty;
}

/**
 * A subsection missing from its place may have been moved by TikTok: reports the first other top-level key that holds
 * it, or the top level itself, and whether it still matches its schema. Keys whose layout already has a subsection of
 * that name are skipped, so a name two sections share is never taken for a move.
 */
function report_found_elsewhere(
  { root, known_keys, collector }: Validation_Context,
  section: string,
  subsection: string,
  schema: z.core.$ZodType,
) {
  const found = find_elsewhere(root, known_keys, section, subsection);
  if (!found) return;
  const fits = z.safeParse(schema, read_null_as_empty(schema, found.value)).success;

  add_issue(collector, {
    section,
    kind: "found_elsewhere",
    path: [subsection],
    expected: get_expected_types(schema),
    received: get_json_type_name(found.value),
    found_in: found.key === null || known_keys.has(found.key) ? found.key : (name_unknown_keys([found.key])[0] ?? "*"),
    fits,
    ...(!fits && { shape: describe_shape(found.value) }),
  });
}

function find_elsewhere(
  root: Record<string, unknown>,
  known_keys: Known_Keys,
  section: string,
  subsection: string,
): { key: string | null; value: unknown } | null {
  for (const [key, container] of Object.entries(root)) {
    if (key === section || known_keys.get(key)?.subsections.has(subsection)) continue;
    if (is_plain_object(container) && Object.hasOwn(container, subsection))
      return { key, value: container[subsection] };
  }
  if (Object.hasOwn(root, subsection) && !known_keys.has(subsection)) return { key: null, value: root[subsection] };
  return null;
}

/**
 * Reports unknown top-level keys, and unknown keys directly under every known top-level key: under a top-level key
 * only the newer layout has, they are reported under the section that owns it (`newer_layout_owners`), with that key
 * as `under`.
 */
function report_unknown_keys(root: Record<string, unknown>, known_keys: Known_Keys, collector: Issue_Collector) {
  const unknown_sections = Object.keys(root).filter((key) => !known_keys.has(key));
  for (const { key, ...found } of describe_unknown_keys(root, unknown_sections)) {
    add_issue(collector, { ...found, section: key, path: [] });
  }

  for (const [top_level_key, { section, subsections }] of known_keys) {
    const container = root[top_level_key];
    if (!is_plain_object(container)) continue;

    const unknown_keys = Object.keys(container).filter((child) => !subsections.has(child));
    for (const { key, ...found } of describe_unknown_keys(container, unknown_keys)) {
      const under = top_level_key === section ? {} : { under: top_level_key };
      add_issue(collector, { ...found, ...under, section, path: [key] });
    }
  }
}

/** Every top-level key either layout uses, with the section it is reported under and the subsections it can hold. */
function get_known_keys(): Known_Keys {
  const known_keys: Known_Keys = new Map();
  const add = (key: string, section: string, subsections: string[]) => {
    const entry = known_keys.get(key) ?? { section, subsections: new Set<string>() };
    subsections.forEach((subsection) => entry.subsections.add(subsection));
    known_keys.set(key, entry);
  };

  for (const config of section_configs) add(config.data_key, config.data_key, Object.keys(config.schema.shape));
  for (const [key, section] of Object.entries(newer_layout_owners)) add(key, section, []);
  for (const [section, moved] of Object.entries(newer_layout_locations)) {
    for (const [subsection, keys] of Object.entries(moved ?? {})) {
      for (const key of keys ?? []) add(key, newer_layout_owners[key] ?? section, [subsection]);
    }
  }
  return known_keys;
}
