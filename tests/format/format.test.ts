import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  format_compact,
  format_count,
  format_date,
  format_date_time,
  format_decimal,
  format_month,
  format_period,
  format_period_of,
  format_relative,
  format_time,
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

describe("format_compact", () => {
  test("shortens big numbers to at most one decimal", () => {
    assert.equal(format_compact(0), "0");
    assert.equal(format_compact(999), "999");
    assert.equal(format_compact(12.6), "13");
    assert.equal(format_compact(1250), "1.3K");
    assert.equal(format_compact(12345), "12.3K");
    assert.equal(format_compact(1500000), "1.5M");
  });

  test("drops a trailing .0", () => {
    assert.equal(format_compact(1000), "1K");
    assert.equal(format_compact(50000), "50K");
    assert.equal(format_compact(123100), "123.1K");
  });

  test("rolls over to the next unit instead of printing 1000K", () => {
    assert.equal(format_compact(999950), "1M");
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
  test("reads the export's local timestamps", () => {
    const date = to_date("2026-12-04 01:09:45");
    assert.ok(date);
    assert.equal(date.getFullYear(), 2026);
    assert.equal(date.getMonth(), 11);
    assert.equal(date.getDate(), 4);
    assert.equal(date.getHours(), 1);
    assert.equal(date.getMinutes(), 9);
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
    assert.equal(normalize_spaces(format_time(date)), "1:09 AM");
    assert.equal(normalize_spaces(format_date_time(date)), "Dec 4, 2026, 1:09 AM");
    assert.equal(normalize_spaces(format_date_time("2026-12-04 13:30:00")), "Dec 4, 2026, 1:30 PM");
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

describe("format_period_of", () => {
  test("finds the first and last readable dates in any order", () => {
    const period = format_period_of([
      "2026-03-04 10:00:00",
      "not a date",
      "2025-11-30 23:59:59",
      "2026-01-01 00:00:00",
    ]);
    assert.equal(normalize_spaces(period), "Nov 2025 – Mar 2026");
  });

  test("is empty without readable dates", () => {
    assert.equal(format_period_of([]), "");
    assert.equal(format_period_of(["never"]), "");
  });

  test("skips the Unix time 0 placeholders TikTok writes for missing dates", () => {
    assert.equal(format_period_of(["1969-12-31 16:00:00", "2026-11-30 21:00:00"]), "Nov 2026");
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
