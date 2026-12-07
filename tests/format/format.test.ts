import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  does_clock_have_12_hours,
  format_count,
  format_date,
  format_date_time,
  format_day_range,
  format_decimal,
  format_duration,
  format_estimate,
  format_hour,
  format_month,
  format_period,
  format_period_of,
  format_relative,
  format_time,
  format_time_range,
  format_weekday_date,
  pluralize,
  to_date,
} from "@/lib/format";

describe("format_count", () => {
  test("adds thousands separators", () => {
    assert.equal(format_count(0), "0");
    assert.equal(format_count(2997), "2,997");
    assert.equal(format_count(50000), "50,000");
    assert.equal(format_count(1234567), "1,234,567");
  });

  test("accepts numeric strings, as the export stores some counts as strings", () => {
    assert.equal(format_count("2042"), "2,042");
    assert.equal(format_count("1,507"), "1,507");
    assert.equal(format_count(" 12 "), "12");
  });

  test("passes other strings through unchanged", () => {
    assert.equal(format_count("N/A"), "N/A");
    assert.equal(format_count(""), "");
    assert.equal(format_count(Number.NaN), "NaN");
  });
});

describe("format_decimal", () => {
  test("keeps at most one decimal", () => {
    assert.equal(format_decimal(1012.63), "1,012.6");
    assert.equal(format_decimal(2), "2");
    assert.equal(format_decimal(2.04), "2");
    assert.equal(format_decimal("499.5"), "499.5");
  });
});

describe("pluralize", () => {
  test("uses the singular only for exactly one", () => {
    assert.equal(pluralize(1, "post", "posts"), "1 post");
    assert.equal(pluralize(0, "post", "posts"), "0 posts");
    assert.equal(pluralize(2997, "login", "logins"), "2,997 logins");
  });
});

describe("to_date", () => {
  test("reads the export's times as UTC, whether or not they say so", () => {
    assert.equal(to_date("2026-12-04 01:09:45")?.toISOString(), "2026-12-04T01:09:45.000Z");
    assert.equal(to_date("2026-12-04 01:09:45 UTC")?.toISOString(), "2026-12-04T01:09:45.000Z");
    assert.equal(to_date("2026-12-04 01:09")?.toISOString(), "2026-12-04T01:09:00.000Z");
  });

  test("reads date-only values as local days", () => {
    const date = to_date("2026-03-04");
    assert.ok(date);
    assert.equal(date.getDate(), 4);
    assert.equal(date.getHours(), 0);
  });

  test("reads the profile's birth date format", () => {
    const date = to_date("06-Sep-1976");
    assert.ok(date);
    assert.equal(date.getFullYear(), 1976);
    assert.equal(date.getMonth(), 8);
    assert.equal(date.getDate(), 6);
  });

  test("returns null for unreadable values", () => {
    assert.equal(to_date("not a date"), null);
    assert.equal(to_date("06-Foo-1976"), null);
  });
});

describe("date formats", () => {
  const date = new Date(2026, 11, 4, 1, 9, 45);

  test("format_date", () => {
    assert.equal(format_date(date), "Dec 4, 2026");
    assert.equal(format_date("06-Sep-1976", "long"), "September 6, 1976");
  });

  test("format_time and format_date_time", () => {
    const time = does_clock_have_12_hours() ? "1:09 AM" : "01:09";
    assert.equal(normalize_spaces(format_time(date)), time);
    assert.equal(normalize_spaces(format_date_time(date)), `Dec 4, 2026, ${time}`);
    assert.equal(format_date_time("2026-12-04 13:30:00"), format_date_time(new Date(Date.UTC(2026, 11, 4, 13, 30))));
  });

  test("format_month", () => {
    assert.equal(format_month(date), "December 2026");
  });

  test("unreadable dates are shown as they came", () => {
    assert.equal(format_date("sometime"), "sometime");
    assert.equal(format_date_time("sometime"), "sometime");
  });
});

describe("format_period", () => {
  test("spans months and years", () => {
    assert.equal(normalize_spaces(format_period(new Date(2025, 10, 3), new Date(2026, 10, 20))), "Nov 2025 – Nov 2026");
  });

  test("collapses a single month and accepts reversed ends", () => {
    assert.equal(format_period(new Date(2026, 10, 20), new Date(2026, 10, 3)), "Nov 2026");
  });

  test("is empty when an end is unreadable", () => {
    assert.equal(format_period("never", new Date(2026, 10, 3)), "");
  });
});

describe("days, hours and lengths of time", () => {
  test("format_weekday_date and format_day_range", () => {
    assert.equal(format_weekday_date(new Date(2026, 8, 12)), "Sat, Sep 12, 2026");
    assert.equal(
      normalize_spaces(format_day_range(new Date(2026, 5, 8), new Date(2026, 11, 3))),
      "Jun 8 – Dec 3, 2026",
    );
    assert.equal(format_day_range(new Date(2026, 5, 8), new Date(2026, 5, 8, 12)), "Jun 8, 2026");
  });

  test("format_time_range names the half of the day once when both ends share it", () => {
    const range = (start: number, end: number) =>
      normalize_spaces(format_time_range(new Date(2026, 8, 12, start, 30), new Date(2026, 8, 12, end, 5)));
    assert.equal(range(20, 23), does_clock_have_12_hours() ? "8:30 – 11:05 PM" : "20:30 – 23:05");
    assert.equal(range(23, 25), does_clock_have_12_hours() ? "11:30 PM – 1:05 AM" : "23:30 – 01:05");
  });

  test("format_hour", () => {
    const hours = does_clock_have_12_hours()
      ? ["12 AM", "9 AM", "12 PM", "9 PM"]
      : ["00:00", "09:00", "12:00", "21:00"];
    assert.deepEqual([0, 9, 12, 21].map(format_hour), hours);
  });

  test("format_duration", () => {
    const minute = 60_000;
    assert.equal(normalize_spaces(format_duration(20_000)), "under 1 min");
    assert.equal(normalize_spaces(format_duration(45.9 * minute)), "45 min");
    assert.equal(normalize_spaces(format_duration(120 * minute)), "2 h");
    assert.equal(normalize_spaces(format_duration(199.5 * minute)), "3 h 19 min");
    assert.equal(normalize_spaces(format_duration(121.2 * 60 * minute)), "121 h");
    assert.equal(normalize_spaces(format_duration(1400 * 60 * minute)), "1,400 h");
  });

  test("format_estimate rounds to the nearest minute", () => {
    assert.equal(normalize_spaces(format_estimate(20_000)), "under 1 min");
    assert.equal(normalize_spaces(format_estimate(16.6 * 60_000)), "17 min");
    assert.equal(normalize_spaces(format_estimate(59.7 * 60_000)), "1 h");
  });
});

describe("format_period_of", () => {
  test("finds the first and last readable dates in any order", () => {
    const period = format_period_of([
      "2026-03-04 10:00:00",
      "not a date",
      "2025-11-15 23:59:59",
      "2026-01-01 00:00:00",
    ]);
    assert.equal(normalize_spaces(period), "Nov 2025 – Mar 2026");
  });

  test("is empty without readable dates", () => {
    assert.equal(format_period_of([]), "");
    assert.equal(format_period_of(["never"]), "");
  });

  test("skips the Unix time 0 placeholders TikTok writes for missing dates", () => {
    assert.equal(format_period_of(["1969-12-31 16:00:00", "2026-11-15 21:00:00"]), "Nov 2026");
    assert.equal(format_period_of(["1970-01-01 00:00:00"]), "");
  });
});

describe("format_relative", () => {
  const now = new Date(2026, 11, 4, 12, 0, 0);

  test("recent times count seconds, minutes and hours", () => {
    assert.equal(format_relative(new Date(2026, 11, 4, 11, 59, 59, 600), now), "now");
    assert.equal(format_relative(new Date(2026, 11, 4, 11, 55), now), "5 minutes ago");
    assert.equal(format_relative(new Date(2026, 11, 4, 9, 0), now), "3 hours ago");
  });

  test("older times use calendar days, weeks, months and years, grammatically", () => {
    assert.equal(format_relative(new Date(2026, 11, 3, 8, 0), now), "yesterday");
    assert.equal(format_relative(new Date(2026, 10, 30), now), "4 days ago");
    assert.equal(format_relative(new Date(2026, 10, 25), now), "last week");
    assert.equal(format_relative(new Date(2026, 10, 18), now), "2 weeks ago");
    assert.equal(format_relative(new Date(2026, 9, 30), now), "last month");
    assert.equal(format_relative(new Date(2026, 5, 4), now), "6 months ago");
    assert.equal(format_relative(new Date(2025, 11, 1), now), "last year");
    assert.equal(format_relative(new Date(2023, 11, 1), now), "3 years ago");
  });

  test("future dates read forward and unreadable ones are empty", () => {
    assert.equal(format_relative(new Date(2026, 11, 6, 12), now), "in 2 days");
    assert.equal(format_relative("never", now), "");
  });
});

function normalize_spaces(text: string) {
  return text.replace(/\s/g, " ");
}
