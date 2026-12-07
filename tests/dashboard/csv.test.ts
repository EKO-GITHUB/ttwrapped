import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { type Csv_Column, build_csv, to_file_name } from "@/lib/dashboard/csv";

process.env.TZ = "America/New_York";

type Row = { text: string; count?: number; date?: string };

const columns: Csv_Column<Row>[] = [{ header: "Text", value: (row) => row.text }];

describe("build_csv", () => {
  test("starts with a byte order mark and ends every line with CRLF", () => {
    assert.equal(build_csv([{ text: "hi" }], columns).join(""), "\uFEFFText\r\nhi\r\n");
  });

  test("quotes commas, quotes and line breaks", () => {
    assert.equal(cell_of('say "hi", you'), '"say ""hi"", you"');
    assert.equal(cell_of("two\nlines"), '"two\nlines"');
    assert.equal(cell_of("plain; text"), "plain; text");
  });

  test("keeps a spreadsheet from running text as a formula", () => {
    assert.equal(cell_of("=1+1"), "'=1+1");
    assert.equal(cell_of("+1 555 0100"), "'+1 555 0100");
    assert.equal(cell_of("-2+3"), "'-2+3");
    assert.equal(cell_of("@SUM(A1)"), "'@SUM(A1)");
    assert.equal(cell_of("\t=1+1"), "'\t'=1+1");
    assert.equal(cell_of("\r=1+1"), "\"'\r'=1+1\"");
    assert.equal(cell_of("\n=1+1"), "\"'\n'=1+1\"");
    assert.equal(cell_of("＝1+1"), "'＝1+1");
    assert.equal(cell_of("⁨=1+1⁩"), "'=1+1");
    assert.equal(cell_of('=HYPERLINK("https://example.com","x")'), '"\'=HYPERLINK(""https://example.com"",""x"")"');
  });

  test("also where the spreadsheet separates cells with semicolons", () => {
    assert.equal(cell_of("hi;=1+1"), "hi;'=1+1");
    assert.equal(cell_of("hi; @SUM(A1);+1"), "hi; '@SUM(A1);'+1");
    assert.equal(cell_of("hi\n=1+1;"), '"hi\n\'=1+1;"');
  });

  test("leaves text alone that only contains such a character", () => {
    assert.equal(cell_of("1+1=2"), "1+1=2");
    assert.equal(cell_of("eggs\n- milk"), '"eggs\n- milk"');
    assert.equal(cell_of(";-)"), ";-)");
  });

  test("writes numbers as numbers, also negative ones, and nothing for a missing value", () => {
    const rows = [{ text: "", count: -3 }, { text: "" }];
    assert.deepEqual(lines_of(rows, [{ header: "Count", value: (row) => row.count }]), ["Count", "-3", ""]);
  });

  test("writes dates in the visitor's time zone and names it in the header", () => {
    const rows = [{ text: "", date: "2026-09-13 00:30:00" }, { text: "", date: "=later" }, { text: "" }];
    assert.deepEqual(lines_of(rows, [{ header: "Watched", date: (row) => row.date }]), [
      "Watched (America/New_York)",
      "2026-09-12 20:30:00",
      "'=later",
      "",
    ]);
  });

  test("keeps every row of a long list", () => {
    const rows = Array.from({ length: 12_345 }, (_, index) => ({ text: `row ${index}` }));
    const lines = lines_of(rows, columns);
    assert.equal(lines.length, 12_346);
    assert.equal(lines.at(-1), "row 12344");
  });
});

describe("to_file_name", () => {
  test("keeps letters of any language and replaces what file systems refuse", () => {
    assert.equal(to_file_name('messages with a/b:"c"?'), "messages_with_a_b_c_");
    assert.equal(to_file_name("chat_müller.99"), "chat_müller.99");
    assert.equal(to_file_name("tiktok_found_हिन्दी गाना"), "tiktok_found_हिन्दी_गाना");
  });
});

function cell_of(text: string) {
  return build_csv([{ text }], columns).join("").slice("\uFEFFText\r\n".length, -"\r\n".length);
}

function lines_of(rows: Row[], row_columns: Csv_Column<Row>[]) {
  return build_csv(rows, row_columns).join("").slice(1, -2).split("\r\n");
}
