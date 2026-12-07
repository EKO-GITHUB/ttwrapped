import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { day_to_date, to_day } from "@/lib/dashboard/calendar_day";
import { calculate_video_ages, get_posted_time } from "@/lib/dashboard/video_age";
import { get_watch_patterns } from "@/lib/dashboard/watch_patterns";
import { get_watch_views } from "@/lib/dashboard/watch_views";
import { build_evening_watcher, build_video_link, format_utc } from "./evening_watcher";

process.env.TZ = "America/New_York";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

describe("a made-up person in New York who watches in the evening", () => {
  const views = get_watch_views(build_evening_watcher());
  const patterns = get_watch_patterns(views)!;

  test("counts the videos and the days from June 8 to December 3", () => {
    assert.equal(patterns.total.videos, 15_600);
    assert.equal(patterns.days.length, 153);
    assert.equal(patterns.days_covered, 179);
    assert.equal(day_to_date(patterns.first_day).toDateString(), "Mon Jun 08 2026");
    assert.equal(day_to_date(patterns.last_day).toDateString(), "Thu Dec 03 2026");
  });

  test("estimates about 121 hours from the gaps between videos", () => {
    assert.equal(Math.round(patterns.total.estimated_ms / HOUR), 121);
  });

  test("puts most videos at 9 PM and none after midnight", () => {
    const videos = patterns.hours.map((hour) => hour.videos);
    assert.equal(videos.indexOf(Math.max(...videos)), 21);
    assert.equal(
      videos.slice(0, 20).reduce((sum, count) => sum + count, 0),
      0,
    );
    assert.equal(
      videos.reduce((sum, count) => sum + count, 0),
      15_600,
    );
  });

  test("puts Saturday first by a little, and nothing on Tuesdays", () => {
    const by_weekday = patterns.weekdays.map((weekday) => weekday.videos);
    assert.deepEqual(by_weekday, [2500, 2600, 0, 2600, 2600, 2500, 2800]);
    assert.deepEqual(
      patterns.weekdays.map((weekday) => weekday.videos_per_day),
      [100, 100, 0, 100, 100, 100, 112],
    );
  });

  test("counts each month, and compares them by the days the history covers", () => {
    assert.deepEqual(
      patterns.months.map(({ month, days, videos }) => [month + 1, days, videos]),
      [
        [6, 23, 1900],
        [7, 31, 2700],
        [8, 31, 2700],
        [9, 30, 2800],
        [10, 31, 2700],
        [11, 30, 2600],
        [12, 3, 200],
      ],
    );
    assert.equal(Math.round(patterns.months[3]!.videos_per_day), 93);
  });

  test("finds the busiest day", () => {
    const busiest = patterns.days.reduce((best, day) => (day.videos > best.videos ? day : best));
    assert.equal(day_to_date(busiest.day).toDateString(), "Sat Sep 12 2026");
    assert.equal(busiest.videos, 400);
  });

  test("finds 153 sittings, the longest from 8:30 to 11:49 PM with 400 videos", () => {
    assert.equal(patterns.sittings.length, 153);
    const longest = patterns.sittings.reduce((best, sitting) =>
      sitting.end - sitting.start > best.end - best.start ? sitting : best,
    );
    assert.equal(new Date(longest.start).toString().slice(0, 21), "Sat Sep 12 2026 20:30");
    assert.equal(new Date(longest.end).toString().slice(0, 21), "Sat Sep 12 2026 23:49");
    assert.equal(longest.videos, 400);
  });

  test("finds the streaks of 6 days between Tuesdays and the breaks of one day", () => {
    const { longest_streak, longest_break } = patterns;
    assert.equal(longest_streak.days, 6);
    assert.equal(longest_streak.times, 25);
    assert.equal(day_to_date(longest_streak.first_day).toDateString(), "Wed Nov 25 2026");
    assert.equal(day_to_date(longest_streak.last_day).toDateString(), "Mon Nov 30 2026");
    assert.equal(longest_break?.days, 1);
    assert.equal(longest_break?.times, 26);
    assert.equal(day_to_date(longest_break!.last_day).toDateString(), "Tue Dec 01 2026");
  });

  test("reads how old the videos were from their IDs", () => {
    const ages = calculate_video_ages(views)!;
    assert.equal(ages.videos, 15_600);
    assert.equal(Math.round(ages.median_ms / DAY), 23);
    assert.equal(
      ages.groups.reduce((sum, group) => sum + group.videos, 0),
      15_600,
    );
    assert.equal(ages.groups.find((group) => group.id === "older")?.videos, 0);
  });
});

describe("get_watch_views", () => {
  test("sorts newest first and leaves out entries without a date", () => {
    const views = get_watch_views([
      { Date: "2026-03-01 10:00:00", Link: "a" },
      { Date: "", Link: "b" },
      { Date: "2026-03-02 10:00:00 UTC", Link: "c" },
      { Date: "1970-01-01 00:00:00", Link: "d" },
    ]);
    assert.deepEqual(
      views.map((view) => view.link),
      ["c", "a"],
    );
  });

  test("counts a gap as watch time up to 3 minutes, and 21 seconds before a break of 10", () => {
    const start = Date.UTC(2026, 2, 1, 10);
    const times = [0, 40, 40 + 599, 40 + 599 + 600].map((seconds) => start + seconds * 1000);
    const views = get_watch_views(times.map((time) => ({ Date: format_utc(time), Link: "" })).reverse());
    assert.deepEqual(
      views.map((view) => view.estimated_ms / 1000),
      [21, 21, 180, 40],
    );
  });

  test("reads a history once", () => {
    const list = [{ Date: "2026-03-01 10:00:00", Link: "a" }];
    assert.equal(get_watch_views(list), get_watch_views(list));
  });
});

describe("get_watch_patterns", () => {
  test("has nothing to say without videos", () => {
    assert.equal(get_watch_patterns([]), null);
  });

  test("counts a late night to the evening before, until 5 AM in the local time zone", () => {
    const patterns = patterns_of([
      "2026-08-01 03:59:00",
      "2026-08-01 04:01:00",
      "2026-08-01 08:59:00",
      "2026-08-01 09:00:00",
    ]);
    assert.deepEqual(
      patterns.days.map((day) => [day_to_date(day.day).toDateString(), day.videos]),
      [
        ["Fri Jul 31 2026", 3],
        ["Sat Aug 01 2026", 1],
      ],
    );
    assert.deepEqual(
      patterns.months.map(({ month, days, videos }) => [month + 1, days, videos]),
      [
        [7, 1, 3],
        [8, 1, 1],
      ],
    );
    assert.deepEqual([patterns.weekdays[5]?.videos, patterns.weekdays[6]?.videos], [3, 1]);
    assert.deepEqual(
      [23, 0, 4, 5].map((hour) => patterns.hours[hour]?.videos),
      [1, 1, 1, 1],
    );
    assert.equal(patterns.longest_streak.days, 2);
  });

  test("counts days over both clock changes as one day each", () => {
    for (const [from, to] of [
      [Date.UTC(2026, 2, 7, 17), Date.UTC(2026, 2, 10, 17)],
      [Date.UTC(2026, 9, 31, 17), Date.UTC(2026, 10, 3, 17)],
    ] as const) {
      const dates: string[] = [];
      for (let time = from; time <= to; time += DAY) dates.push(format_utc(time));
      const patterns = patterns_of(dates);
      assert.equal(patterns.days_covered, 4);
      assert.equal(patterns.longest_streak.days, 4);
      assert.equal(patterns.longest_break, null);
    }
  });

  test("keeps months without a video between two with some", () => {
    const patterns = patterns_of(["2025-11-20 12:00:00", "2026-02-10 12:00:00"]);
    assert.deepEqual(
      patterns.months.map(({ year, month, days, videos }) => [year, month + 1, days, videos]),
      [
        [2025, 11, 11, 1],
        [2025, 12, 31, 0],
        [2026, 1, 31, 0],
        [2026, 2, 10, 1],
      ],
    );
    assert.equal(patterns.longest_break?.days, 81);
  });

  test("ends a sitting at a gap of 10 minutes, and leaves out videos logged in a burst", () => {
    const start = Date.UTC(2026, 2, 1, 12);
    const seconds = [0, 30, 60, 100, 101, 102, 103, 104, 140, 140, 140 + 599, 140 + 599 + 600];
    const patterns = patterns_of(seconds.map((second) => format_utc(start + second * 1000)));
    assert.deepEqual(
      patterns.sittings.map((sitting) => [(sitting.end - sitting.start) / 1000, sitting.videos]),
      [
        [739, 5],
        [0, 1],
      ],
    );
    assert.equal(patterns.total.videos, 12);
  });
});

describe("get_posted_time", () => {
  const uploaded = Date.UTC(2026, 10, 6, 12, 30, 15);

  test("is null for a link that doesn't say when the video was posted", () => {
    assert.equal(get_posted_time(build_video_link(uploaded), uploaded + DAY), uploaded);
    assert.equal(get_posted_time("https://www.tiktok.com/@someone", uploaded + DAY), null);
  });

  test("is null when the video would have been seen before its upload, except by a few seconds", () => {
    assert.equal(get_posted_time(build_video_link(uploaded), uploaded - DAY), null);
    assert.equal(get_posted_time(build_video_link(uploaded), uploaded - 5000), uploaded);
  });
});

describe("calculate_video_ages", () => {
  test("counts a video once, at its first view, and finds the oldest somebody stayed on", () => {
    const swiped_link = build_video_link(Date.UTC(2017, 4, 1));
    const old_link = build_video_link(Date.UTC(2019, 4, 1));
    const new_link = build_video_link(Date.UTC(2026, 2, 1, 10));
    const ages = calculate_video_ages(
      get_watch_views([
        { Date: "2026-03-20 12:00:00", Link: new_link },
        { Date: "2026-03-02 12:00:33", Link: new_link },
        { Date: "2026-03-02 12:00:03", Link: old_link },
        { Date: "2026-03-02 12:00:00", Link: swiped_link },
        { Date: "2026-03-01 12:00:00", Link: new_link },
        { Date: "2026-03-01 11:30:00", Link: "https://www.tiktok.com/@someone" },
        { Date: "2026-03-01 11:00:00", Link: "" },
      ]),
    );
    assert.deepEqual([ages?.videos, ages?.different], [3, 4]);
    assert.deepEqual(
      ages?.groups.filter((group) => group.videos > 0),
      [
        { id: "day", videos: 1 },
        { id: "older", videos: 2 },
      ],
    );
    assert.equal(ages?.oldest?.link, old_link);
  });

  test("the oldest can be one that was swiped away at first and stayed on when it came up again", () => {
    const old_link = build_video_link(Date.UTC(2017, 4, 1));
    const new_link = build_video_link(Date.UTC(2026, 2, 1, 10));
    const ages = calculate_video_ages(
      get_watch_views([
        { Date: "2026-03-05 12:00:30", Link: new_link },
        { Date: "2026-03-05 12:00:00", Link: old_link },
        { Date: "2026-03-02 12:00:03", Link: new_link },
        { Date: "2026-03-02 12:00:00", Link: old_link },
      ]),
    );
    assert.equal(ages?.videos, 2);
    assert.deepEqual([ages?.oldest?.link, ages?.oldest?.watched], [old_link, Date.UTC(2026, 2, 5, 12)]);
  });

  test("is null when no link has an upload time", () => {
    assert.equal(calculate_video_ages(get_watch_views([{ Date: "2026-03-01 12:00:00", Link: "" }])), null);
  });
});

describe("to_day", () => {
  test("turns back into the same local date", () => {
    for (const text of ["2026-03-08T02:30:00", "2026-11-01T23:59:59", "2024-02-29T00:00:00"]) {
      assert.equal(day_to_date(to_day(new Date(text))).toDateString(), new Date(text).toDateString());
    }
  });
});

function patterns_of(dates: string[]) {
  return get_watch_patterns(get_watch_views(dates.map((date) => ({ Date: date, Link: "" })).reverse()))!;
}
