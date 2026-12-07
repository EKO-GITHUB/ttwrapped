import assert from "node:assert/strict";
import { test } from "node:test";
import { create_date_format, format_relative_time } from "@/lib/hausa_dates";

const LOCALES = ["ha", "en-GB"];

test("a browser without Hausa gets the same names of months and weekdays as the others", (context) => {
  const options = (["long", "short"] as const).flatMap((length) => [{ month: length }, { weekday: length }]);
  const days = Array.from({ length: 12 }, (_, month) => new Date(2026, month, 1 + month));
  const write = () => options.map((option) => days.map((day) => create_date_format(LOCALES, option).format(day)));
  const expected = write();
  context.mock.method(Intl.DateTimeFormat, "supportedLocalesOf", () => []);
  assert.deepEqual(write(), expected);
  assert.ok(expected.flat().includes("Litinin"));

  const medium = create_date_format(LOCALES, { dateStyle: "medium" });
  assert.equal(medium.format(new Date(2026, 4, 4)), "4 May 2026");
  const range = medium.formatRange(new Date(2025, 11, 7), new Date(2026, 9, 6));
  assert.equal(range.replace(/\s/g, " "), "7 Dis 2025 – 6 Okt 2026");
  const long = create_date_format(LOCALES, { dateStyle: "long" }).formatToParts(new Date(2026, 4, 4));
  assert.equal(long.map(({ value }) => value).join(""), "4 Mayu 2026");
});

test("and the same words for how long ago something was", (context) => {
  const units = ["minute", "hour", "day", "week", "month", "year"] as const;
  const write = () => [
    format_relative_time(LOCALES, 0, "second"),
    format_relative_time(LOCALES, 0, "day"),
    ...units.flatMap((unit) => [-1, -2, -11].map((value) => format_relative_time(LOCALES, value, unit))),
  ];
  const expected = write();
  context.mock.method(Intl.DateTimeFormat, "supportedLocalesOf", () => []);
  assert.deepEqual(write(), expected);
});
