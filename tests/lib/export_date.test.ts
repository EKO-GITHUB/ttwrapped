import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { get_upload_time, parse_export_date } from "@/lib/export_date";
import { to_date } from "@/lib/format";

const NOW = Date.UTC(2026, 11, 4);

describe("parse_export_date", () => {
  test("reads every form of a date-time as UTC", () => {
    const with_seconds = Date.UTC(2026, 11, 4, 1, 9, 45);
    for (const text of [
      "2026-12-04 01:09:45",
      "2026-12-04 01:09:45 UTC",
      "2026-12-04T01:09:45",
      "2026-12-04T01:09:45Z",
      "2026-12-04T03:09:45+02:00",
    ]) {
      assert.equal(parse_export_date(text), with_seconds, text);
    }

    const without_seconds = Date.UTC(2026, 11, 4, 1, 9);
    for (const text of ["2026-12-04 01:09", "2026-12-04 01:09 UTC", "2026-12-04T01:09Z"]) {
      assert.equal(parse_export_date(text), without_seconds, text);
    }

    assert.equal(parse_export_date("2026-12-04T01:09:45.123Z"), with_seconds + 123);
    assert.equal(parse_export_date("2024-02-29 23:59:59"), Date.UTC(2024, 1, 29, 23, 59, 59));
    assert.equal(parse_export_date("1970-01-01 00:00:00"), 0);
  });

  test("gives NaN for text that is no date", () => {
    for (const text of [
      "",
      "N/A",
      "None",
      "2026-13-04 01:09:45",
      "2026-00-04 01:09:45",
      "2026-12-32 01:09:45",
      "2026-12-04 25:09:45",
      "2026-12-04 01:60:45",
      "2026-12-04 01:09:4",
      "20x6-12-04 01:09:45",
      "2026-12-0a 01:09:45",
    ]) {
      assert.ok(Number.isNaN(parse_export_date(text)), text);
    }
  });
});

describe("to_date", () => {
  test("keeps a date without a time on its own day, and reads date-times as UTC", () => {
    const get_day = (text: string) => {
      const date = to_date(text);
      return date && [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours()];
    };
    assert.deepEqual(get_day("2026-12-04"), [2026, 12, 4, 0]);
    assert.deepEqual(get_day("06-Sep-1976"), [1976, 9, 6, 0]);
    assert.equal(to_date(" 2026-12-04 01:09:45 ")?.getTime(), Date.UTC(2026, 11, 4, 1, 9, 45));
    assert.equal(to_date("06-Foo-1976"), null);
    assert.equal(to_date("N/A"), null);
  });
});

describe("get_upload_time", () => {
  const create_number = (seconds: number, rest = 12_345) => BigInt(seconds) * BigInt(2 ** 32) + BigInt(rest);
  const uploaded_at = Date.UTC(2018, 9, 5, 12, 30);
  const video_number = create_number(uploaded_at / 1000);

  test("finds it in links to videos and photos", () => {
    for (const link of [
      `https://www.tiktokv.com/share/video/${video_number}/`,
      `https://www.tiktok.com/@some.one/video/${video_number}?lang=en`,
      `https://www.tiktok.com/@some.one/photo/${video_number}`,
    ]) {
      assert.equal(get_upload_time(link, NOW), uploaded_at, link);
    }
  });

  test("gives NaN when there is none, or one that can't be", () => {
    for (const link of [
      "",
      "https://www.tiktok.com/@some.one",
      "https://www.tiktokv.com/share/video/12345/",
      `https://www.tiktok.com/music/${video_number}`,
      `https://www.tiktokv.com/share/video/${create_number(Date.UTC(2013, 11, 31) / 1000)}/`,
      `https://www.tiktokv.com/share/video/${create_number(NOW / 1000 + 1)}/`,
    ]) {
      assert.ok(Number.isNaN(get_upload_time(link, NOW)), link);
    }
  });
});
