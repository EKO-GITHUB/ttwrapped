import { z } from "zod";
import { Section_Config, section_configs } from "./constants";
import {
  Issue_Collector,
  add_issue,
  build_empty_value,
  describe_zod_issues,
  finalize_issues,
  find_unknown_keys,
  get_json_type_name,
  is_plain_object,
  name_unknown_keys,
} from "./schema_drift";
import { Validated_Sections } from "./types";

/**
 * Validates a parsed TikTok export section by section, and within a section subsection by subsection.
 * A subsection that does not match the schema is replaced by an empty value of the right shape; a section is
 * only invalid when it is missing or not an object. Every difference is reported in `schema_issues`.
 * Pure: no browser APIs and no store access.
 */
export function validate_sections(parsed_data: unknown): Validated_Sections {
  const collector: Issue_Collector = new Map();
  const root = is_plain_object(parsed_data) ? parsed_data : {};
  const section_state: Record<string, unknown> = {};

  for (const config of section_configs) {
    const section_data = validate_section(config, root[config.data_key], collector);
    section_state[config.key] = section_data;
    section_state[`${config.key}_is_valid`] = section_data !== null;
  }

  report_unknown_sections(root, collector);

  return {
    ...(section_state as Omit<Validated_Sections, "schema_issues">),
    schema_issues: finalize_issues(collector),
  };
}

function validate_section(
  config: Section_Config,
  raw_section: unknown,
  collector: Issue_Collector,
): Record<string, unknown> | null {
  if (!is_plain_object(raw_section)) {
    add_issue(collector, {
      section: config.data_key,
      kind: "missing_section",
      path: [],
      expected: ["object"],
      received: get_json_type_name(raw_section),
    });
    return null;
  }

  const section_data: Record<string, unknown> = {};

  for (const [subsection, schema] of Object.entries(config.schema.shape)) {
    const value = raw_section[subsection];
    const result = z.safeParse(schema, value);

    if (result.success) {
      section_data[subsection] = result.data;
    } else {
      section_data[subsection] = z.parse(schema, build_empty_value(schema));
      const issues = describe_zod_issues(config.data_key, subsection, schema, value, result.error.issues);
      issues.forEach((issue) => add_issue(collector, issue));
    }
  }

  find_unknown_keys(config.data_key, config.schema, raw_section).forEach((issue) => add_issue(collector, issue));

  return section_data;
}

function report_unknown_sections(root: Record<string, unknown>, collector: Issue_Collector) {
  const known_sections = new Set<string>(section_configs.map((config) => config.data_key));
  const unknown_sections = Object.keys(root).filter((key) => !known_sections.has(key));
  const names = name_unknown_keys(unknown_sections);

  unknown_sections.forEach((key, index) =>
    add_issue(collector, {
      section: names[index] ?? "*",
      kind: "unknown_key",
      path: [],
      expected: ["undefined"],
      received: get_json_type_name(root[key]),
    }),
  );
}
