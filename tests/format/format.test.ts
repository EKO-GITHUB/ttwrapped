import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { LANGUAGE_CODES, Language } from "@/i18n/languages";
import { t } from "@/i18n/texts";
import {
  does_clock_have_12_hours,
  fix_date,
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
  format_short_month,
  format_time,
  format_time_range,
  format_weekday,
  format_weekday_date,
  get_date_format,
  list_weekdays,
  split_date_time,
  to_date,
} from "@/lib/format";
import { use_language } from "../use_language";

afterEach(() => use_language("en"));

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

  test("split_date_time gives the date and the time, in the order of the language", () => {
    for (const language of LANGUAGE_CODES) {
      use_language(language);
      const [first, second] = split_date_time(date);
      assert.equal(normalize_spaces(`${first} ${second}`), normalize_spaces(format_date_time(date)));
      const [date_text, time_text] = language === "vi" ? [second, first] : [first, second];
      assert.match(date_text, /2026/, language);
      assert.match(time_text, /0?1.09/, language);
    }
  });

  test("split_date_time leaves the comma with the date", () => {
    assert.equal(split_date_time(date)[0], "Dec 4, 2026,");
  });

  test("the first of a month is written as French and Italian need it, other days and languages as they are", () => {
    use_language("fr");
    assert.equal(normalize_spaces(format_date("2026-05-01", "long")), "1er mai 2026");
    assert.equal(normalize_spaces(format_date("2026-05-11", "long")), "11 mai 2026");
    assert.match(normalize_spaces(format_weekday_date("2026-05-01")), /^ven\. 1er mai 2026$/);
    assert.match(normalize_spaces(split_date_time(new Date(2026, 4, 1, 1, 9))[0]), /^1er mai 2026/);
    use_language("it");
    assert.equal(normalize_spaces(format_date("2026-05-01", "long")), "1º maggio 2026");
    use_language("es");
    assert.match(format_date("2026-05-01", "long"), /^1 de mayo/);
  });

  test("Telugu and Marathi dates have their comma before the year", () => {
    use_language("te");
    assert.equal(fix_date("7, జూన్ 2026"), "7 జూన్, 2026");
    assert.equal(fix_date("7 జూన్"), "7 జూన్");
    use_language("mr");
    assert.equal(normalize_spaces(format_weekday_date("2026-10-11")), "रवि, 11 ऑक्टो, 2026");
  });

  test("Thai dates have the years of the common era, without its name", () => {
    use_language("th");
    assert.equal(normalize_spaces(format_date("2026-09-12", "long")), "12 กันยายน 2026");
    assert.equal(normalize_spaces(format_date("2026-09-12")), "12 ก.ย. 2026");
  });

  test("numbers and dates are those of the visitor's country where our texts allow it", () => {
    const write = (language: Language, ...browser_languages: string[]) => {
      use_language(language, browser_languages);
      return [format_count(24_556), t("shared.duration_hours", { hours: 1400 }), format_date("2026-05-01")];
    };
    const [mexico, spain, chile] = [write("es", "es-MX"), write("es", "en", "es-ES"), write("es", "es-CL", "es")];
    assert.deepEqual([mexico[0], spain[0], chile[0]], ["24,556", "24.556", "24.556"]);
    assert.deepEqual(
      [mexico[1], spain[1], chile[1]].map((text) => text?.match(/[\d.,]+/)?.[0]),
      ["1,400", "1400", "1.400"],
    );
    for (const [, , date] of [mexico, spain, chile]) assert.equal(normalize_spaces(date!), "1 may 2026");

    for (const tag of ["en", "en-US", "en-PH", "en-US@posix", "de-DE"])
      assert.equal(write("en", tag)[2], "May 1, 2026", tag);
    for (const tag of ["en-GB", "en-AU", "en-IN"]) assert.equal(write("en", "de", tag)[2], "1 May 2026", tag);
    assert.equal(write("de", "de-CH")[0], "24.556");
  });

  test("the week starts on the calendar's first day", () => {
    const start = (language: Language, ...browser_languages: string[]) => {
      use_language(language, browser_languages);
      return list_weekdays().slice(0, 2);
    };
    assert.deepEqual(
      [start("en"), start("en", "en-GB"), start("de"), start("ar")],
      [
        [0, 1],
        [1, 2],
        [1, 2],
        [6, 0],
      ],
    );
  });

  test("format_weekday counts from Sunday", () => {
    assert.deepEqual(
      [0, 1, 6].map((weekday) => format_weekday(weekday)),
      ["Sunday", "Monday", "Saturday"],
    );
    assert.equal(format_weekday(3, "short"), "Wed");
  });

  test("format_short_month has names in every language that writes months with letters", () => {
    for (const language of LANGUAGE_CODES) {
      use_language(language);
      assert.match(format_short_month(date), /\p{L}/u, language);
    }
    use_language("bg");
    assert.equal(format_short_month(date), "дек");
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

  test("format_day_range has both months in every language", () => {
    const [start, end] = [new Date(2026, 5, 8), new Date(2026, 11, 6)];
    for (const language of LANGUAGE_CODES) {
      use_language(language);
      const months = [start, end].map((date) =>
        get_date_format({ dateStyle: "medium" })
          .formatToParts(date)
          .find(({ type }) => type === "month")
          ?.value.replace(/^0/, ""),
      );
      const range = format_day_range(start, end);
      for (const month of months) assert.ok(month && range.includes(month), `${language}: ${range}`);
    }
    use_language("sw");
    assert.equal(normalize_spaces(format_day_range(start, end)), "8 Jun – 6 Des 2026");
  });

  test("a range of times runs like the page", () => {
    const write = (end: number) => format_time_range(new Date(2026, 8, 12, 20, 30), new Date(2026, 8, 12, end, 5));
    for (const language of ["ar", "he", "ur"] as const) {
      use_language(language);
      for (const range of [write(23), write(25)]) {
        assert.match(range, /^\u2067\u2068[^\u2069]+\u2069 – \u2068[^\u2069]+\u2069\u2069$/);
      }
    }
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
    assert.deepEqual(
      [0, 9, 12, 21].map((hour) => normalize_spaces(format_hour(hour))),
      hours,
    );
  });

  test("a time keeps its order on a page that runs from right to left", () => {
    use_language("ur");
    const time = new Date(2026, 8, 12, 20, 5);
    for (const text of [format_hour(20), format_time(time), format_date_time(time), split_date_time(time)[1]]) {
      assert.match(text, /\u2068[^\u2068\u2069]+\u2069$/);
    }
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
    use_language("he");
    assert.equal(format_relative(new Date(2026, 11, 4, 10), now), "לפני שעתיים");
    use_language("en");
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
