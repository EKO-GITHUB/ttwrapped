import JSZip from "jszip";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { File_Error, describe_load_error } from "@/stores/load_error";
import { parse_file } from "@/stores/parse_file";
import { parse_txt_export } from "@/stores/parse_txt_export";
import { TXT_EXPORTS } from "../formats/txt_exports";

const WATCHED = "Date: 2026-11-01 20:01:00 UTC\nLink: https://www.tiktokv.com/share/video/1/\n";

describe("parse_file", () => {
  test("reads JSON and TXT, on their own and in a ZIP, whatever the file is called", async () => {
    const json = { format: "json", data: { Post: {} } };
    const txt = {
      format: "txt",
      data: parse_txt_export([{ path: "Watch History.txt", text: WATCHED }]),
      only_file: "Watch History.txt",
    };

    assert.deepEqual(await read("user_data_tiktok.json", '{"Post":{}}'), json);
    assert.deepEqual(await read("user_data_tiktok.txt", '\uFEFF{"Post":{}}'), json);
    assert.deepEqual(await read("TikTok_Data", await zip({ "user_data_tiktok.json": '{"Post":{}}' })), json);
    assert.deepEqual(await read("Watch History.txt", WATCHED), txt);
    assert.deepEqual(await read("TikTok_Data.zip", await zip({ "TikTok/Activity/Watch History.txt": WATCHED })), txt);
  });

  test("takes TikTok's JSON before TXT files, TXT files before other JSON, and skips what macOS adds", async () => {
    const format_of = async (files: Record<string, string>) => (await read("a.zip", await zip(files))).format;
    assert.equal(await format_of({ "Watch History.txt": WATCHED, "user_data.json": "{}" }), "json");
    assert.equal(await format_of({ "other.json": "{}", "Watch History.txt": WATCHED }), "txt");
    assert.equal(await format_of({ "other.json": "{}", "readme.txt": "hi" }), "json");
    assert.equal(await format_of({ "__MACOSX/._user_data.json": "\0", "Watch History.txt": WATCHED }), "txt");
  });

  test("reads every file of a TXT export", async () => {
    const files = Object.fromEntries(TXT_EXPORTS["2026-11 TXT"].map(({ path, text }) => [path, text]));
    assert.deepEqual(await read("TikTok_Data.zip", await zip(files)), {
      format: "txt",
      data: parse_txt_export(TXT_EXPORTS["2026-11 TXT"]),
    });
  });

  test("says what is wrong with any other file and what to choose instead", async () => {
    const inner_zip = await zip({ "user_data.json": "{}" });
    const german = {
      "TikTok/Aktivität/Wiedergabeverlauf.txt": "Datum: 2026-11-01\nLink: https://www.tiktokv.com/share/video/1/",
    };
    const cases: [string, string | Uint8Array<ArrayBuffer>, RegExp, RegExp][] = [
      ["a.html", "\n<!DOCTYPE html><html></html>", /web page \(HTML\)/, /Choose the ZIP/],
      ["TikTok_Data.zip", "<html>Sign in</html>", /web page \(HTML\)/, /start it again/],
      ["a.pdf", "%PDF-1.7", /PDF/, /Choose the ZIP/],
      ["a.mp4", "\0\0\0 ftyp", /\.mp4 files/, /Choose the ZIP/],
      ["a", "text", /this kind of file/, /Choose the ZIP/],
      ["a.json", "", /empty/, /again/],
      ["a.json", '{"Post":', /damaged or incomplete/, /again/],
      ["a.zip", "PK\u0003\u0004 cut off", /can't be opened/, /again/],
      ["a.zip", await zip({ "photo.jpg": "x", "notes.txt": "x" }), /no TikTok data in this ZIP/, /TikTok_Data/],
      ["a.zip", await zip({}), /no TikTok data in this ZIP/, /TikTok_Data/],
      ["a.zip", await zip({ "x/TikTok_Data_1.zip": inner_zip }), /another ZIP inside/, /“TikTok_Data_1\.zip”/],
      ["a.zip", await zip(german), /in this language/, /JSON/],
      ["Watch History.txt", "You have no data in this section", /no data in “Watch History\.txt”/, /whole ZIP/],
      ["Wiedergabeverlauf.txt", "Datum: 2026-11-01", /doesn't know this TXT/, /whole ZIP/],
    ];
    for (const [name, content, title, advice] of cases) {
      const error = await read(name, content).then(
        () => assert.fail(`${name} was read`),
        (reason: unknown) => reason,
      );
      assert.ok(error instanceof File_Error, `${name}: ${String(error)}`);
      assert.match(error.load_error.title, title);
      assert.match(error.load_error.advice, advice);
    }
  });
});

describe("describe_load_error", () => {
  test("blames the connection, not the file, when code couldn't be loaded", () => {
    const error = Object.assign(new Error("Failed to load chunk /_next/a.js"), { name: "ChunkLoadError" });
    const { title, advice } = describe_load_error(error);
    assert.doesNotMatch(title, /file/);
    assert.match(advice, /nothing wrong with your file.*connection/);
    assert.doesNotMatch(describe_load_error(error, "demo").advice, /your file/);
  });

  test("keeps the text of an unexpected error as a detail", () => {
    assert.equal(describe_load_error(new Error("odd")).details, "odd");
    assert.match(describe_load_error("odd", "demo").title, /demo/);
  });
});

function read(name: string, content: string | Uint8Array<ArrayBuffer>) {
  return parse_file(new File([content], name), async () => {});
}

async function zip(files: Record<string, string | Uint8Array>): Promise<Uint8Array<ArrayBuffer>> {
  const archive = new JSZip();
  for (const [path, content] of Object.entries(files)) archive.file(path, content);
  return new Uint8Array(await archive.generateAsync({ type: "arraybuffer" }));
}
