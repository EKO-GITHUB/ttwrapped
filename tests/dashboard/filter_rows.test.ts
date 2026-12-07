import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { date_column } from "@/components/analytics/shared/date_column";
import { filter_rows } from "@/components/analytics/shared/filter_rows";
import { video_column } from "@/components/analytics/shared/video_columns";
import { type Watch_View, get_watch_views } from "@/lib/dashboard/watch_views";
import { use_language } from "../use_language";

process.env.TZ = "America/New_York";

type Row = { date: string; link: string };

const late_evening = { date: "2026-09-13 03:30:00", link: "https://www.tiktokv.com/share/video/7549000000000000001/" };
const next_day = { date: "2026-09-13 18:00:00", link: "https://www.tiktokv.com/share/video/7549000000000000002/" };
const rows = [next_day, late_evening];
const columns = [
  date_column<Row>((row) => row.date),
  video_column<Row>({ get_link: (row) => row.link, get_date: (row) => row.date }),
];

afterEach(() => use_language("en"));

test("finds a day in the visitor's time zone, not the export's", () => {
  assert.deepEqual(filter_rows(rows, columns, "Sep 12, 2026"), [late_evening]);
  assert.deepEqual(filter_rows(rows, columns, "2026-09-13"), [next_day]);
  assert.deepEqual(filter_rows(rows, columns, "sunday"), [next_day]);
});

test("finds a video by any link to it", () => {
  assert.deepEqual(filter_rows(rows, columns, "https://www.tiktok.com/@somebody/video/7549000000000000002?is_copy=1"), [
    next_day,
  ]);
  assert.deepEqual(filter_rows(rows, columns, "no such thing"), []);
});

test("a date with slashes isn't a link", () => {
  use_language("ja");
  const linked = { date: "2025-01-01 12:00:00", link: "https://example.com/2026/09/12" };
  assert.deepEqual(filter_rows([linked, ...rows], columns, "2026/09/12"), [late_evening]);
});

test("an empty search keeps the list itself", () => {
  assert.equal(filter_rows(rows, columns, "  "), rows);
});

test("finds watched videos by the day they count to, which runs until 5 AM", () => {
  const views = get_watch_views([
    { Date: "2026-09-13 09:00:00", Link: "at 5 AM" },
    { Date: "2026-09-13 08:59:00", Link: "before 5 AM" },
    { Date: "2026-09-13 01:00:00", Link: "in the evening" },
  ]);
  const watched_columns = [{ ...date_column((row: Watch_View) => row.time), search_day: (row: Watch_View) => row.day }];
  const find = (query: string) => filter_rows(views, watched_columns, query).map((view) => view.link);
  assert.deepEqual(find("Sep 12, 2026"), ["before 5 AM", "in the evening"]);
  assert.deepEqual(find("Sep 13, 2026"), ["at 5 AM"]);
});
