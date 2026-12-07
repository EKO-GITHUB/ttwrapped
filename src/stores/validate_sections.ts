import { z } from "zod";
import { App_Data_Schema } from "@/types/App_Data_Schema";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";
import { newer_layout_locations, newer_layout_owners, other_names, section_configs } from "./constants";
import { describe_shape } from "./field_shape";
import { get_json_type_name, is_plain_object } from "./json_types";
import { Read_Result, read_value, tidy_value, to_path_key, use_known_names } from "./read_value";
import {
  Issue_Collector,
  Loss,
  Schema_Issue,
  add_issue,
  describe_unknown_keys,
  describe_zod_issues,
  finalize_issues,
  find_new_content,
  get_expected_types,
  get_issue_loss,
  is_empty_object,
  name_unknown_keys,
} from "./schema_drift";
import type { Export_Format, Validated_Sections } from "./types";

type Known_Keys = Map<string, { section: string; subsections: Record<string, true> }>;

type Validation_Context = {
  root: Record<string, unknown>;
  known_keys: Known_Keys;
  collector: Issue_Collector;
  /** Known to differ from the schema: made before TikTok renamed its sections, or a TXT export. */
  is_other_format: boolean;
};

/** A subsection as found in the export. `moved_to` is the place TikTok moved it to when the app doesn't know that place. */
type Found_Subsection = { value: unknown; moved_to?: { key: string | null; is_read: boolean } };

/** `app_schema` and `read` are null for a subsection the app doesn't show. */
type Subsection = {
  name: string;
  schema: z.core.$ZodType;
  app_schema: z.core.$ZodType | null;
  found: Found_Subsection | null;
  value: unknown;
  read: Read_Result | null;
};

/**
 * Reads a parsed TikTok export, whichever of TikTok's formats it is in, and notes how it differs from the schema.
 *
 * There is no list of whole formats to match: exports carry no version, and TikTok changes parts of them independently.
 * Each subsection is looked up on its own, by every name (`other_names`) and in every place (`newer_layout_locations`)
 * TikTok has used, then anywhere else. What the app shows of it (`App_Data_Schema`) is read as far as possible
 * (`read_value`); a subsection that can't be read is replaced by an empty one, and a section is only invalid when none
 * of it can be found.
 *
 * Apart from that, the whole subsection is compared with `TikTok_Data_Schema`. Every difference is recorded in
 * `schema_issues`, under the schema's section names, with how much the app lost by it. `{}` is recorded as
 * `empty_subsection`, which is not drift.
 * Pure: no browser APIs and no store access.
 *
 * `format` is what the export was read from: a TXT export comes in the same shape (`parse_txt_export`), but always differs
 * from the schema.
 */
export function validate_sections(parsed_data: unknown, format: Export_Format = "json"): Validated_Sections {
  const known_keys = get_known_keys();
  const raw_root = is_plain_object(parsed_data) ? parsed_data : {};
  const context: Validation_Context = {
    root: use_known_layout_names(raw_root, known_keys),
    known_keys,
    collector: new Map(),
    is_other_format: format === "txt" || is_older_export(raw_root),
  };

  const sections = new Map(
    Object.entries(TikTok_Data_Schema.shape).map(([section, schema]) => [
      section,
      validate_section(section, schema, context),
    ]),
  );
  report_unknown_keys(context);

  const section_state: Record<string, unknown> = {};
  for (const { key, data_key } of section_configs) {
    const section_data = sections.get(data_key) ?? null;
    section_state[key] = section_data;
    section_state[`${key}_is_valid`] = section_data !== null;
  }

  const issues = finalize_issues(context.collector);
  return {
    ...(section_state as Omit<Validated_Sections, "schema_issues">),
    schema_issues: context.is_other_format ? issues.filter(matters_in_other_format) : issues,
  };
}

function validate_section(
  section: string,
  section_schema: z.ZodObject,
  context: Validation_Context,
): Record<string, unknown> | null {
  const { root, collector } = context;
  const subsections = Object.entries(section_schema.shape).map(([name, schema]) =>
    read_subsection(section, name, schema, context),
  );

  const own_section = root[section];
  const is_missing =
    !is_plain_object(own_section) &&
    subsections.every(({ found }) => !found || (found.moved_to && !found.moved_to.is_read));

  if (is_missing && !context.is_other_format) {
    add_issue(collector, {
      section,
      kind: "missing_section",
      path: [],
      expected: ["object"],
      received: get_json_type_name(own_section),
      loss: get_app_section(section) ? "all" : "none",
    });
    subsections.forEach((subsection) => report_moved(section, subsection, context));
  } else {
    subsections.forEach((subsection) => report_subsection(section, subsection, context));
  }
  if (is_missing) return null;

  return Object.fromEntries(subsections.flatMap(({ name, read }) => (read ? [[name, read.data]] : [])));
}

function read_subsection(
  section: string,
  name: string,
  schema: z.core.$ZodType,
  { root, known_keys }: Validation_Context,
): Subsection {
  const app_section = get_app_section(section);
  const app_schema = app_section && Object.hasOwn(app_section, name) ? (app_section[name] ?? null) : null;
  const read = (value: unknown) => app_schema && read_value(app_schema, value);
  const base = { name, schema, app_schema };

  const known_place = find_in_known_places(root, section, name);
  if (known_place) {
    const value = tidy_value(schema, known_place.value);
    return { ...base, found: known_place, value, read: read(value) };
  }

  const elsewhere = find_elsewhere(root, known_keys, section, name);
  if (!elsewhere) return { ...base, found: null, value: undefined, read: read(undefined) };

  // Something else may go by the same name there, so it is only read when it has everything the app looks for, except
  // fields that some exports leave out.
  const value = tidy_value(schema, elsewhere.value);
  const read_there = read(value);
  const is_read =
    read_there !== null &&
    read_there.is_readable &&
    describe_differences(section, name, schema, value, read_there).every((issue) => get_issue_loss(issue) === "none");
  const found = { value, moved_to: { key: elsewhere.key, is_read } };
  return { ...base, found, value: undefined, read: is_read ? read_there : read(undefined) };
}

function report_subsection(section: string, subsection: Subsection, context: Validation_Context) {
  const { name, schema, found, value, read } = subsection;
  const { collector } = context;
  if (found?.moved_to?.is_read) {
    report_moved(section, subsection, context);
    return;
  }

  const differences = describe_differences(section, name, schema, value, read);
  const is_nothing_exported = is_empty_object(value) || (!found && context.is_other_format);
  if (differences.length > 0 && is_nothing_exported) {
    add_issue(collector, {
      section,
      kind: "empty_subsection",
      path: [name],
      expected: get_expected_types(schema),
      received: get_json_type_name(value),
    });
  } else if (differences.length > 0) {
    differences.forEach((issue) => add_issue(collector, issue));
    report_moved(section, subsection, context);
  }

  find_new_content(section, name, schema, value).forEach((issue) => add_issue(collector, issue));
}

/** How a subsection differs from its schema, and what the app lost by each difference. */
function describe_differences(
  section: string,
  name: string,
  schema: z.core.$ZodType,
  value: unknown,
  read: Read_Result | null,
) {
  const result = z.safeParse(schema, value);
  if (result.success) return [];
  const loss_where_lost = read?.is_readable && read.data !== undefined ? "some" : "all";
  const get_loss = (path: string[]): Loss => (read?.lost.has(to_path_key(path)) ? loss_where_lost : "none");
  return describe_zod_issues(section, name, schema, value, result.error.issues, get_loss);
}

/** Reports where a subsection missing from its known places was found, and whether it still matches its schema. */
function report_moved(
  section: string,
  { name, schema, app_schema, found }: Subsection,
  { known_keys, collector }: Validation_Context,
) {
  if (!found?.moved_to) return;
  const { key, is_read } = found.moved_to;
  const fits = z.safeParse(schema, found.value).success;

  add_issue(collector, {
    section,
    kind: "found_elsewhere",
    path: [name],
    expected: get_expected_types(schema),
    received: get_json_type_name(found.value),
    loss: app_schema && !is_read ? "all" : "none",
    found_in: key === null || known_keys.has(key) ? key : (name_unknown_keys([key])[0] ?? "*"),
    fits,
    ...(!fits && { shape: describe_shape(found.value) }),
  });
}

/**
 * The subsection from its own section, else from where the newer layout keeps it; null when the export has neither.
 * A place where it is `{}` is used only when no other place has it with content, since TikTok writes `{}` for a
 * subsection it has nothing to export for and keeps some subsections in more than one place.
 */
function find_in_known_places(
  root: Record<string, unknown>,
  section: string,
  subsection: string,
): Found_Subsection | null {
  const locations: Partial<Record<string, Partial<Record<string, string[]>>>> = newer_layout_locations;
  let empty: Found_Subsection | null = null;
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
 * The first other top-level key that holds the subsection, or the top level itself (null). Keys whose layout already
 * has a subsection of that name are skipped, so a name two sections share is never taken for a move.
 */
function find_elsewhere(
  root: Record<string, unknown>,
  known_keys: Known_Keys,
  section: string,
  subsection: string,
): { key: string | null; value: unknown } | null {
  for (const [key, container] of Object.entries(root)) {
    if (key === section || Object.hasOwn(known_keys.get(key)?.subsections ?? {}, subsection)) continue;
    if (!is_plain_object(container)) continue;
    const names = use_known_names(container, { [subsection]: true });
    if (Object.hasOwn(names, subsection)) return { key, value: names[subsection] };
  }
  if (Object.hasOwn(root, subsection) && !known_keys.has(subsection)) return { key: null, value: root[subsection] };
  return null;
}

/**
 * Reports unknown top-level keys, and unknown keys directly under every known top-level key: under a top-level key
 * only the newer layout has, they are reported under the section that owns it (`newer_layout_owners`), with that key
 * as `under`.
 */
function report_unknown_keys({ root, known_keys, collector }: Validation_Context) {
  const unknown_sections = Object.keys(root).filter((key) => !known_keys.has(key));
  for (const { key, ...found } of describe_unknown_keys(root, unknown_sections)) {
    add_issue(collector, { ...found, section: key, path: [] });
  }

  for (const [top_level_key, { section, subsections }] of known_keys) {
    const container = root[top_level_key];
    if (!is_plain_object(container)) continue;

    const unknown_keys = Object.keys(container).filter((child) => !Object.hasOwn(subsections, child));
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
    const entry = known_keys.get(key) ?? { section, subsections: {} };
    for (const subsection of subsections) entry.subsections[subsection] = true;
    known_keys.set(key, entry);
  };

  for (const [section, schema] of Object.entries(TikTok_Data_Schema.shape)) {
    add(section, section, Object.keys(schema.shape));
  }
  for (const [key, section] of Object.entries(newer_layout_owners)) add(key, section, []);
  for (const [section, moved] of Object.entries(newer_layout_locations)) {
    for (const [subsection, keys] of Object.entries(moved ?? {})) {
      for (const key of keys ?? []) add(key, newer_layout_owners[key] ?? section, [subsection]);
    }
  }
  return known_keys;
}

/** The export with its top-level keys and the subsections directly under them called what the schema calls them. */
function use_known_layout_names(root: Record<string, unknown>, known_keys: Known_Keys): Record<string, unknown> {
  const entries = Object.entries(use_known_names(root, Object.fromEntries(known_keys))).map(([key, container]) => {
    const subsections = known_keys.get(key)?.subsections;
    return [key, subsections && is_plain_object(container) ? use_known_names(container, subsections) : container];
  });
  return Object.fromEntries(entries);
}

/** Whether TikTok made the export before it renamed its sections: it has old section names and no current ones. */
function is_older_export(raw_root: Record<string, unknown>): boolean {
  const renamed = Object.keys(TikTok_Data_Schema.shape).filter((section) => other_names.has(section));
  const has = (key: string) => Object.hasOwn(raw_root, key);
  return (
    renamed.some((section) => other_names.get(section)?.some(has)) &&
    ![...renamed, ...Object.keys(newer_layout_owners)].some(has)
  );
}

/**
 * How these exports differ from the schema is no news. Only what the app lost is kept, except for fields they simply
 * don't have.
 */
function matters_in_other_format(issue: Schema_Issue): boolean {
  const loss = get_issue_loss(issue);
  return issue.kind === "empty_subsection" || loss === "all" || (loss === "some" && issue.received !== "undefined");
}

function get_app_section(section: string): Readonly<Record<string, z.core.$ZodType>> | null {
  const sections: Partial<Record<string, z.ZodObject>> = App_Data_Schema.shape;
  return sections[section]?.shape ?? null;
}
