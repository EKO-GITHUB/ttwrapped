import type { z } from "zod";
import { App_Data_Schema } from "@/types/App_Data_Schema";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";
import { build_empty_value, find_known_name, get_def } from "./read_value";

export type Txt_File = { path: string; text: string };

type Txt_Record = Record<string, string>;

type Label = { name: string; is_known: boolean };

type Subsection = { section: string; schema: z.core.$ZodType; is_shown: boolean };

/** Fields people write themselves, so a value can go on over several lines, some of which may look like a label. */
const MULTI_LINE_FIELDS = new Set(["AdInterestCategories", "Title", "bioDescription", "comment"]);

const LONGEST_LABEL = 100;
const DUTCH_NOT_AVAILABLE = "n.v.t.";
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/;
const UTC_DATE_PATTERN = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC$/;
const CHAT_TITLE_START = /^>>>(?=.*:\s*$)/m;
const CHAT_MESSAGE_PATTERN = /^\[?(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})(?: UTC)?\]? ([^:]+): ?(.*)$/;
/** What browsers, file managers and people add to the name of a copy, and a number at the end of a part's name. */
const COPY_SUFFIX_PATTERN = /(?:\s*[([].*|_\d+|\s+-?\s*copy.*|\s+-\s.*|[\s-]+\d+)$/i;

const subsections = get_subsections();

/**
 * Turns TikTok's TXT export into the shape of its JSON export, so everything after it is the same for both.
 *
 * A TXT export has one file per subsection, named after it. Only that name counts: the folders are grouped and spelled
 * differently from export to export. A file holds records of "Label: value" lines with a blank line between them. The
 * labels are the JSON's field names in words ("Search Term"), so files and labels are matched like any other spelling
 * of a name, and the names only TXT exports use are in `other_names`. TikTok translates both.
 *
 * TikTok leaves out files it has no data for, so every section is there, empty when it has no files.
 */
export function parse_txt_export(files: Txt_File[]): Record<string, Record<string, unknown>> {
  const texts = new Map<string, string[]>();
  for (const { path, text } of files) {
    const name = get_txt_subsection(path);
    if (name && subsections[name]?.is_shown) texts.set(name, [...(texts.get(name) ?? []), text]);
  }

  const data: Record<string, Record<string, unknown>> = Object.fromEntries(
    Object.keys(App_Data_Schema.shape).map((section) => [section, {}]),
  );
  for (const [name, parts] of texts) {
    const { section, schema } = subsections[name]!;
    const text = parts.map(to_plain_lines).join("\n\n");
    data[section] = { ...data[section], [name]: read_subsection(text, schema) };
  }
  return data;
}

/** The subsection a file of a TXT export holds, or null when its name isn't one TTWrapped knows. */
export function get_txt_subsection(path: string): string | null {
  const file_name = path.split(/[\\/]/).at(-1) ?? "";
  const name = file_name.replace(/\.txt$/i, "");
  return (
    find_known_name(name, subsections) ?? find_known_name(name.replace(COPY_SUFFIX_PATTERN, ""), subsections) ?? null
  );
}

/**
 * The subsection as the JSON export has it. When the file only says that there is no data, a list is empty, so slides can
 * still count it as zero, and anything else is `{}`. A file that can't be made sense of is passed on as text, for
 * validation to find it unreadable.
 */
function read_subsection(text: string, schema: z.core.$ZodType): Record<string, unknown> {
  const shape = get_shape(schema);
  if (has_no_data(text)) return build_empty_lists(shape);

  for (const [key, field] of Object.entries(shape)) {
    const def = get_def(unwrap(field));
    if (def.type === "array") return { [key]: read_list(text, def.element) ?? text };
    if (def.type === "object") return { [key]: read_map(text, field) ?? text };
    if (def.type === "record") {
      const value_def = get_def(unwrap(def.valueType));
      if (value_def.type === "array") return { [key]: read_chats(text, value_def.element) ?? text };
      const records = read_list(text, def.valueType);
      return { [key]: records ? Object.fromEntries(records.entries()) : text };
    }
  }
  const [only_field = ""] = Object.keys(shape);
  return read_map(text, schema) ?? { [only_field]: text };
}

function build_empty_lists(shape: Readonly<Record<string, z.core.$ZodType>>): Record<string, unknown> {
  const entries = Object.entries(shape).flatMap(([key, field]) => {
    const { type } = get_def(unwrap(field));
    return type === "array" || type === "record" ? [[key, build_empty_value(unwrap(field))]] : [];
  });
  return Object.fromEntries(entries);
}

function read_list(text: string, schema: z.core.$ZodType): Txt_Record[] | null {
  const records = read_records(text, schema);
  return records.length ? records : null;
}

/**
 * A record starts where the file's first label comes back, not at every blank line, since a comment can have blank lines
 * in it. This runs over every line of a watch history, which can have hundreds of thousands of records.
 */
function read_records(text: string, schema: z.core.$ZodType): Txt_Record[] {
  const lines = text.split("\n");
  const read_label = create_label_reader(get_flat_shape(schema), lines);
  const records: Txt_Record[] = [];
  let record: Txt_Record | null = null;
  let field = "";
  let first_field = "";
  let starts_with_date = false;
  let blank_lines = 0;

  for (const line of lines) {
    if (line === "" || line.trim() === "") {
      blank_lines++;
      continue;
    }
    const label_end = find_label_end(line);
    const label = label_end === -1 ? null : read_label(line.slice(0, label_end));
    const value = label ? read_text_value(line.slice(label_end + 1)) : line.trim();

    if (label && (!record || (label.name === first_field && (!starts_with_date || DATE_PATTERN.test(value))))) {
      if (!record) {
        first_field = label.name;
        starts_with_date = DATE_PATTERN.test(value);
      }
      record = { [label.name]: value };
      records.push(record);
      field = label.name;
    } else if (record) {
      const is_new_field = label && !Object.hasOwn(record, label.name);
      if (MULTI_LINE_FIELDS.has(field) && !(is_new_field && label.is_known)) {
        record[field] += "\n".repeat(blank_lines + 1) + line.trimEnd();
      } else if (is_new_field) {
        record[label.name] = value;
        field = label.name;
      } else if (!label && record[field] === "") {
        record[field] = value;
      }
    }
    blank_lines = 0;
  }
  return records;
}

/** One record for the whole file, such as the profile or the settings; null when none of its labels is known. */
function read_map(text: string, schema: z.core.$ZodType): Record<string, unknown> | null {
  const record: Txt_Record = Object.assign({}, ...read_records(text, schema).reverse());
  const known = get_flat_shape(schema);
  return Object.keys(record).some((name) => Object.hasOwn(known, name)) ? build_map(record, schema) : null;
}

function build_map(record: Txt_Record, schema: z.core.$ZodType): Record<string, unknown> {
  const map: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(get_shape(schema))) {
    const def = get_def(unwrap(field));
    const value = record[key];
    if (def.type === "object") map[key] = build_map(record, field);
    else if (value === undefined) continue;
    else if (def.type !== "array") map[key] = value;
    else if (get_def(def.element).type === "string") map[key] = read_text_list(value);
  }
  return map;
}

/**
 * Chats start with ">>> Chat History with <username>::" and have a line per message: "<date> <username>: <message>".
 * Messages with labels are read too, since the layout of messages in the newest exports isn't confirmed.
 */
function read_chats(text: string, message_schema: z.core.$ZodType): Record<string, Txt_Record[]> | null {
  const chats: Record<string, Txt_Record[]> = {};
  for (const part of text.split(CHAT_TITLE_START).slice(1)) {
    const header_end = part.indexOf("\n");
    const title = (header_end === -1 ? part : part.slice(0, header_end)).trim().replace(/:+$/, "");
    const body = header_end === -1 ? "" : part.slice(header_end + 1);
    const messages = read_messages(body);
    const key = `${title}:`;
    chats[key] = [...(chats[key] ?? []), ...(messages.length ? messages : read_records(body, message_schema))];
  }
  return Object.keys(chats).length ? chats : null;
}

function read_messages(body: string): Txt_Record[] {
  const messages: { Date: string; From: string; Content: string }[] = [];
  let blank_lines = 0;
  for (const line of body.split("\n")) {
    if (line.trim() === "") {
      blank_lines++;
      continue;
    }
    const match = CHAT_MESSAGE_PATTERN.exec(line);
    const last_message = messages.at(-1);
    if (match) messages.push({ Date: match[1]!, From: match[2]!, Content: match[3]! });
    else if (last_message) last_message.Content += "\n".repeat(blank_lines + 1) + line;
    blank_lines = 0;
  }
  return messages;
}

/** The end of the line's label, or -1 when it has none. The colon of a link is not the end of a label. */
function find_label_end(line: string): number {
  const colon = line.indexOf(":");
  return colon < 1 || colon > LONGEST_LABEL || line.startsWith("//", colon + 1) ? -1 : colon;
}

/** The value as the JSON export writes it. Some labels are followed by two colons. */
function read_text_value(text: string): string {
  const value = text.replace(/^:(?=\s|$)/, "").trim();
  if (value === DUTCH_NOT_AVAILABLE) return "N/A";
  return UTC_DATE_PATTERN.test(value) ? value.slice(0, -" UTC".length) : value;
}

/** "[a, b]", or the same without the brackets. */
function read_text_list(value: string): string[] {
  return value
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * A label that isn't in the schema is a field all the same when most records have it, or when the schema doesn't
 * describe the records. Otherwise it may be the start of a line in a text somebody wrote.
 */
function create_label_reader(known: Record<string, unknown>, lines: string[]): (label: string) => Label {
  const labels = new Map<string, Label>();
  const names = Object.keys(known);
  const common_labels = names.some((name) => MULTI_LINE_FIELDS.has(name)) ? find_common_labels(lines) : null;
  return (text) => {
    const cached = labels.get(text);
    if (cached) return cached;

    const name = find_known_name(text, known);
    const label = {
      name: name ?? text.replace(/^[>\s]+/, "").trim(),
      is_known: name !== undefined || !names.length || common_labels?.has(text) === true,
    };
    labels.set(text, label);
    return label;
  };
}

function find_common_labels(lines: string[]): Set<string> {
  const counts = new Map<string, number>();
  for (const line of lines) {
    const label_end = find_label_end(line);
    if (label_end === -1) continue;
    const label = line.slice(0, label_end);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const [record_count = 0] = counts.values();
  return new Set([...counts].filter(([, count]) => count > 1 && count * 2 > record_count).map(([label]) => label));
}

/** TikTok writes one sentence, such as "You have no data in this section", into a file without data. */
export function has_no_data(text: string): boolean {
  const [line, ...more] = text.trim().split("\n", 2);
  return more.length === 0 && (!line || find_label_end(line) === -1);
}

function to_plain_lines(text: string): string {
  const without_bom = text.startsWith("\uFEFF") ? text.slice(1) : text;
  return without_bom.includes("\r") ? without_bom.replace(/\r\n?/g, "\n") : without_bom;
}

function get_subsections(): Record<string, Subsection> {
  const app_sections: Partial<Record<string, z.ZodObject>> = App_Data_Schema.shape;
  return Object.fromEntries(
    Object.entries(TikTok_Data_Schema.shape).flatMap(([section, section_schema]) =>
      Object.entries<z.core.$ZodType>(section_schema.shape).map(([name, schema]) => [
        name,
        { section, schema, is_shown: Object.hasOwn(app_sections[section]?.shape ?? {}, name) },
      ]),
    ),
  );
}

function get_shape(schema: z.core.$ZodType): Readonly<Record<string, z.core.$ZodType>> {
  const def = get_def(unwrap(schema));
  return def.type === "object" ? def.shape : {};
}

/** The fields of an object and of the objects in it: a TXT file lists them one after the other. */
function get_flat_shape(schema: z.core.$ZodType): Record<string, z.core.$ZodType> {
  const entries = Object.entries(get_shape(schema)).flatMap(([key, field]) =>
    get_def(unwrap(field)).type === "object" ? Object.entries(get_flat_shape(field)) : [[key, field] as const],
  );
  return Object.fromEntries(entries);
}

function unwrap(schema: z.core.$ZodType): z.core.$ZodType {
  const def = get_def(schema);
  return def.type === "optional" || def.type === "nullable" ? unwrap(def.innerType) : schema;
}
