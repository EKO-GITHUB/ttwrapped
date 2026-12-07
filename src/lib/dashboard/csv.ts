import { type Date_Input, to_date } from "@/lib/format";
import { save_file } from "@/lib/save_file";

/**
 * One column of a CSV file. `date` columns are written in the visitor's time zone, as on the page, and the header names
 * that zone.
 */
export type Csv_Column<Row> =
  | { header: string; value: (row: Row) => string | number | null | undefined }
  | { header: string; date: (row: Row) => Date_Input | null | undefined };

/** What a "Save as CSV" button saves, besides the rows. `file_name` has no extension. */
export type Csv_File<Row> = { file_name: string; columns: Csv_Column<Row>[] };

/** Excel reads a CSV file as UTF-8 only when it starts with this mark. */
const BYTE_ORDER_MARK = "\uFEFF";
const ROWS_PER_PART = 5000;

/**
 * A spreadsheet runs a cell that starts with one of these as a formula, and messages or usernames in an export were
 * written by other people. An apostrophe in front makes it text. The wide forms are what some Asian versions of Excel
 * also accept.
 */
const FORMULA_START = /^[=+\-@\t\r\n\uFF1D\uFF0B\uFF0D\uFF20]/;

/**
 * Where Excel separates cells with semicolons, it splits text at them, even in quotes, and starts a new row at a line
 * break. What follows is then the start of a cell. A smiley such as ";-)" can't be a formula and stays as it is.
 */
const FORMULA_AFTER_SEPARATOR = /([;\t\r\n]\s*)(?=[=+\-@\uFF1D\uFF0B\uFF0D\uFF20][\p{L}\p{N}("'+\-@=.])/gu;

/** `t` puts these invisible marks around names in right-to-left languages; a spreadsheet would keep them as text. */
const DIRECTION_MARKS = /[⁨⁩]/g;

/** The file in parts, for a Blob: a watch history can be tens of megabytes, too long to join into one string twice. */
export function build_csv<Row>(rows: Row[], columns: Csv_Column<Row>[]): string[] {
  const header = columns.map((column) => format_cell("date" in column ? add_time_zone(column.header) : column.header));
  const parts = [BYTE_ORDER_MARK + header.join(",") + "\r\n"];
  for (let start = 0; start < rows.length; start += ROWS_PER_PART) {
    let part = "";
    for (const row of rows.slice(start, start + ROWS_PER_PART)) {
      part += columns.map((column) => format_cell(read_cell(column, row))).join(",") + "\r\n";
    }
    parts.push(part);
  }
  return parts;
}

export function save_csv<Row>(rows: Row[], { file_name, columns }: Csv_File<Row>) {
  save_file(new Blob(build_csv(rows, columns), { type: "text/csv;charset=utf-8" }), `${to_file_name(file_name)}.csv`);
}

/** Names from the export (a chat partner) can hold characters that file systems refuse. Hindi vowels are marks (`\p{M}`). */
export function to_file_name(name: string) {
  return name.replace(/[^\p{L}\p{M}\p{N}._-]+/gu, "_").slice(0, 80);
}

function read_cell<Row>(column: Csv_Column<Row>, row: Row) {
  if ("value" in column) return column.value(row);
  const value = column.date(row);
  if (value === null || value === undefined) return "";
  const date = to_date(value);
  return date ? format_csv_date(date) : String(value);
}

function format_cell(value: string | number | null | undefined) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value);
  const inner_text = value.replace(DIRECTION_MARKS, "").replace(FORMULA_AFTER_SEPARATOR, "$1'");
  const text = FORMULA_START.test(inner_text) ? `'${inner_text}` : inner_text;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function format_csv_date(date: Date) {
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
  const time = [date.getHours(), date.getMinutes(), date.getSeconds()].map(pad).join(":");
  return `${day} ${time}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function add_time_zone(header: string) {
  return `${header} (${new Intl.DateTimeFormat().resolvedOptions().timeZone})`;
}
