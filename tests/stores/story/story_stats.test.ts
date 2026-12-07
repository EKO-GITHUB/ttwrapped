import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { calculate_story_stats, get_story_day } from "@/stores/story/calculate_story_stats";
import { validate_sections } from "@/stores/validate_sections";
import {
  DAY,
  HOUR,
  MINUTE,
  NOW,
  Person,
  SECOND,
  Video,
  at,
  chat,
  create_export,
  create_link,
  like,
  read_stats,
  repeat,
  scroll,
  times,
} from "./made_up_people";

describe("period", () => {
  const get_period = (person: Person, now?: number) => {
    const stats = read_stats(person, now);
    assert.ok(stats);
    const { start_day, end_day, days, source } = stats.period;
    const to_date = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
    return [to_date(start_day), to_date(end_day), days, source];
  };

  test("is the watch history, up to 365 whole days", () => {
    assert.deepEqual(get_period({ views: scroll({ days: 12 }) }), ["2026-11-22", "2026-12-03", 12, "watch"]);
    assert.deepEqual(get_period({ views: scroll({ days: 180 }) }), ["2026-06-07", "2026-12-03", 180, "watch"]);
    assert.deepEqual(get_period({ views: scroll({ days: 455 }) }), ["2025-12-04", "2026-12-03", 365, "watch"]);
  });

  test("someone who opened TikTok every day for longer than that has 365 of 365 days", () => {
    const views = scroll({ days: 400, per_day: 2, hour: 23 });
    const stats = read_stats({ views });
    assert.equal(stats?.watch?.days_opened, 365);
    assert.equal(stats.period.days, 365);
    assert.equal(stats.watch.count, 730);
  });

  test("ends with the file, not today", () => {
    const period = get_period({ views: scroll({ until: [2024, 11, 20], days: 40 }) });
    assert.deepEqual(period, ["2024-10-12", "2024-11-20", 40, "watch"]);
  });

  test("ignores entries without a real date", () => {
    const views = scroll({ days: 12 });
    const odd = [0, at(2013, 12, 31, 12), NOW + 2 * DAY + MINUTE, at(2099, 1, 1)].map((time) => ({ time, link: "" }));
    const stats = read_stats({ views: [...odd, ...views], likes: [...odd, ...like(views, 3)] });
    assert.equal(stats?.period.days, 12);
    assert.equal(stats.watch?.count, views.length);
    assert.equal(stats.likes?.count, 3);
    assert.equal(stats.likes.oldest?.time, views[0]!.time + 5 * SECOND);
  });

  test("comes from what the person did themselves when there is no watch history", () => {
    const views = undefined;
    const likes = scroll({ days: 1, per_day: 1, until: [2026, 10, 10] });
    const chats = {
      ann: [
        { time: at(2026, 10, 1, 12), from: "ann", content: "hi" },
        { time: at(2026, 10, 5, 12), from: "me", content: "hi" },
      ],
    };
    assert.deepEqual(get_period({ views, likes, chats }), ["2026-10-05", "2026-10-10", 6, "other"]);
    assert.deepEqual(get_period({ views: [], likes, chats }), ["2026-10-05", "2026-10-10", 6, "other"]);
    assert.equal(get_period({ likes: [...likes, { time: at(2022, 1, 1, 12), link: "" }] })[2], 365);
  });

  test("there is none without any dated activity", () => {
    assert.equal(read_stats({}), null);
    assert.equal(read_stats({ username: "ann", views: [], likes: [] }), null);
    assert.equal(read_stats({ views: [{ time: 0, link: "" }] }), null);
  });

  test("other lists count from its first day to a day after the newest video", () => {
    const views = scroll({ days: 10, hour: 20, per_day: 1 });
    const last = views.at(-1)!.time;
    const first_day = at(2026, 11, 24, 5);
    const saves = [first_day - SECOND, first_day, last + DAY, last + DAY + SECOND];
    assert.equal(read_stats({ views, saves })?.saves, 2);
  });
});

describe("buckets", () => {
  test("are days up to 62 days, then calendar weeks with at least 4 days inside", () => {
    assert.equal(read_stats({ views: scroll({ days: 62, per_day: 1 }) })?.buckets.unit, "day");
    const buckets = read_stats({ views: scroll({ days: 63, per_day: 1 }) })?.buckets;
    assert.equal(buckets?.unit, "week");

    for (let days = 63; days < 77; days += 1) {
      for (const last_day of [1, 2, 3, 4, 5, 6, 7]) {
        const { items } = read_stats({ views: scroll({ until: [2026, 11, last_day], days, per_day: 1 }) })!.buckets;
        for (const [index, { start_day, count }] of items.entries()) {
          const weekday = new Date(start_day * DAY).getUTCDay();
          assert.ok(index === 0 ? [1, 2, 3, 4].includes(weekday) : weekday === 1, `starts on weekday ${weekday}`);
          assert.ok(count >= 4 && count <= 7);
        }
      }
    }
  });

  test("the busiest is the one with most entries, not with most a day, and none is on a tie", () => {
    const thursday = [2026, 12, 3] as const;
    const weeks = [
      ...scroll({ until: [2026, 11, 29], days: 91, per_day: 5 }),
      ...scroll({ until: [...thursday], days: 4, per_day: 6 }),
    ];
    assert.equal(read_stats({ views: weeks })?.buckets.busiest, null);
    const same_every_day = scroll({ days: 20, per_day: 2 });
    const one_more = scroll({ until: [2026, 11, 20], days: 1, per_day: 1, hour: 12 });
    assert.equal(read_stats({ views: same_every_day })?.buckets.busiest, null);
    assert.equal(read_stats({ views: [...same_every_day, ...one_more] })?.buckets.busiest, 6);
  });

  test("the busiest week doesn't depend on the day the file was made", () => {
    const binge = scroll({ until: [2026, 9, 12], days: 3, per_day: 50 });
    for (let earlier = 0; earlier < 28; earlier += 1) {
      const everyday = scroll({ until: [2026, 12, 3 - earlier], days: 180, per_day: 3, hour: 12 });
      const { busiest, items } = read_stats({ views: [...everyday, ...binge] })!.buckets;
      assert.equal(items[busiest ?? -1]?.start_day, Date.UTC(2026, 8, 7) / DAY, `${earlier} days earlier`);
    }
  });

  test("without watch history they count likes, saves, comments and own messages", () => {
    const noon = (day: number) => at(2026, 11, day, 12);
    const { buckets } = read_stats({
      likes: [{ time: noon(1), link: "" }],
      saves: [noon(2)],
      comments: [{ time: noon(2), text: "hi" }],
      searches: [{ time: noon(3), term: "pasta" }],
      chats: {
        ann: [
          { time: noon(3), from: "ann", content: "hi" },
          { time: noon(4), from: "me", content: "hi" },
        ],
      },
    })!;
    assert.deepEqual(
      buckets.items.map((item) => item.count),
      [1, 2, 0, 1],
    );
  });
});

describe("watch history", () => {
  const get_watch = (views: Video[]) => read_stats({ views })!.watch!;

  test("a video that came up again counts twice, but is one video", () => {
    const views = scroll({ days: 2, per_day: 10 });
    const again = views.map(({ time, link }) => ({ time: time + HOUR, link }));
    const watch = get_watch([...views, ...again]);
    assert.equal(watch.count, 40);
    assert.equal(watch.different, 20);
    assert.equal(watch.age.dated, 20);
    assert.equal(get_watch(views.map(({ time }) => ({ time, link: "" }))).different, 20);
  });

  test("time is the gaps between videos, 3 minutes at most, and 21 seconds before a break", () => {
    const start = at(2026, 12, 1, 20);
    const gaps = [30 * SECOND, 5 * MINUTE, 10 * MINUTE - SECOND, 10 * MINUTE];
    const moments = [start];
    for (const gap of gaps) moments.push(moments.at(-1)! + gap);
    const watch = get_watch(moments.map((time) => ({ time, link: "" })));
    const expected = 30 * SECOND + 3 * MINUTE + 3 * MINUTE + 21 * SECOND + 21 * SECOND;
    assert.equal(Math.round(watch.total_hours * HOUR), expected);
    assert.equal(Math.round(watch.minutes_per_day * MINUTE), expected);
  });

  test("time a day is for days with TikTok only", () => {
    const watch = get_watch([...scroll({ until: [2026, 11, 1], days: 1 }), ...scroll({ days: 1 })]);
    assert.equal(watch.days_opened, 2);
    assert.equal(Math.round(watch.minutes_per_day * MINUTE), 9 * 8 * SECOND + 21 * SECOND);
  });

  test("seconds per video is the median gap, from 100 gaps on", () => {
    assert.equal(get_watch(scroll({ days: 1, per_day: 100 })).seconds_per_video, null);
    assert.equal(get_watch(scroll({ days: 1, per_day: 101, seconds: 8 })).seconds_per_video, 8);
    assert.equal(get_watch(scroll({ days: 1, per_day: 101, seconds: 0 })).seconds_per_video, 0);
  });

  test("windows add up, and each part of the day has as many as its hours", () => {
    for (const count of [1, 7, 33, 99, 100, 101, 750]) {
      const watch = get_watch(
        times(count, (index) => ({ time: at(2026, 12, 1 + (index % 3), (index * index) % 24, index % 60), link: "" })),
      );
      const add_up = (values: number[]) => values.reduce((a, b) => a + b, 0);
      assert.equal(watch.window_count, Math.min(100, count));
      assert.equal(add_up(watch.day_parts), count);
      assert.equal(add_up(watch.part_windows), watch.window_count);
      for (const [part, hours] of [
        [5, 6, 7, 8, 9, 10],
        [11, 12, 13, 14, 15, 16],
        [17, 18, 19, 20, 21, 22],
        [23, 0, 1, 2, 3, 4],
      ].entries()) {
        assert.equal(add_up(hours.map((hour) => watch.windows[hour]!)), watch.part_windows[part], `${count} videos`);
      }
    }
  });

  test("a part of the day wins with a lead of 3 in 100", () => {
    const get_winner = (...parts: number[]) =>
      get_watch(
        parts.flatMap((count, part) =>
          times(count, (index) => ({ time: at(2026, 12, 1, 5 + 6 * part, 0, index), link: "" })),
        ),
      ).winner;
    assert.equal(get_winner(26, 25, 25, 24), null);
    assert.equal(get_winner(24, 24, 27, 25), null);
    assert.equal(get_winner(24, 24, 28, 24), 2);
    assert.equal(get_winner(50, 50, 0, 0), null);
    assert.equal(get_winner(0, 0, 0, 1), 3);
  });

  test("the busiest day runs until 5 AM, and is the latest on a tie", () => {
    const day = (date: number, ...hours: number[]) =>
      hours.map((hour) => ({ time: at(2026, 11, date, hour, 30), link: `${date} ${hour}` }));
    const { busiest_day } = get_watch([...day(10, 12, 13, 26, 28), ...day(14, 4, 5, 6, 7, 8, 29), ...day(20, 9)]);
    assert.equal(busiest_day.day, Date.UTC(2026, 10, 14) / DAY);
    assert.equal(busiest_day.times.length, 4);
    assert.equal(busiest_day.first_link, "14 5");

    const tied = get_watch([...day(10, 12, 13, 26, 28), ...day(14, 5, 6, 7, 8)]);
    assert.equal(tied.busiest_day.day, Date.UTC(2026, 10, 14) / DAY);
  });

  test("the longest run of days, the most recent one when two are as long", () => {
    const on_days = (...days: number[]) => get_watch(days.map((day) => ({ time: at(2026, 10, day, 12), link: "" })));
    const get_run = (...days: number[]) => {
      const { first_day, days: length } = on_days(...days).longest_run;
      return [new Date(first_day * DAY).getUTCDate(), length];
    };
    assert.deepEqual(get_run(1, 2, 3, 5, 6, 9), [1, 3]);
    assert.deepEqual(get_run(1, 2, 4, 5, 7), [4, 2]);
    assert.deepEqual(get_run(1), [1, 1]);
    assert.deepEqual(on_days(1, 1, 4).per_day, [2, 0, 0, 1]);
  });

  test("the top month, unless two are level or there are fewer than three", () => {
    const get_month = (...counts: number[]) => {
      const { top_month } = get_watch(
        counts.flatMap((count, index) => times(count, (day) => ({ time: at(2026, 8 + index, 1 + day, 12), link: "" }))),
      );
      return top_month && [new Date(top_month.day * DAY).toISOString().slice(0, 10), top_month.count];
    };
    assert.deepEqual(get_month(3, 8, 4, 2), ["2026-09-01", 8]);
    assert.equal(get_month(3, 8, 8, 2), null);
    assert.equal(get_month(3, 8), null);
  });

  test("the quietest month is a whole one with fewer videos than any other", () => {
    const get_month = (...counts: number[]) => {
      const last_day = { time: at(2026, 8 + counts.length, 0, 12), link: "" };
      const views = counts.flatMap((count, index) =>
        times(count, (day) => ({ time: at(2026, 8 + index, 1 + day, 12), link: "" })),
      );
      const month = get_watch([...views, last_day]).quiet_month;
      return month && [new Date(month.day * DAY).toISOString().slice(0, 10), month.count];
    };
    assert.deepEqual(get_month(8, 2, 4), ["2026-09-01", 2]);
    assert.deepEqual(get_month(8, 0, 4), ["2026-09-01", 0]);
    assert.equal(get_month(8, 3, 3, 3), null);
    assert.equal(get_month(8, 2), null);
  });

  test("a night is a day that went on after midnight", () => {
    const count_nights = (...hours: number[]) =>
      get_watch(hours.map((hour, index) => ({ time: at(2026, 11, 1 + index, hour), link: "" }))).nights;
    assert.equal(count_nights(12, 23, 24, 28, 29), 2);
    const twice = [at(2026, 11, 1, 24), at(2026, 11, 1, 25), at(2026, 11, 1, 12)];
    assert.equal(get_watch(twice.map((time) => ({ time, link: "" }))).nights, 1);
  });

  test("the latest night is by the clock, from 9 PM to 4:30 AM", () => {
    const get_night = (...clock_times: [number, number][]) => {
      const time = get_watch(
        clock_times.map(([hour, minute], index) => ({ time: at(2026, 11, 1 + index, hour, minute), link: "" })),
      ).latest_night;
      return time === null ? null : [new Date(time).getDate(), new Date(time).getHours(), new Date(time).getMinutes()];
    };
    assert.deepEqual(get_night([23, 59], [2, 48], [1, 30], [12, 0]), [2, 2, 48]);
    assert.deepEqual(get_night([21, 0], [20, 59]), [1, 21, 0]);
    assert.deepEqual(get_night([2, 48], [23, 0], [2, 48]), [3, 2, 48]);
    assert.deepEqual(get_night([4, 30], [3, 0]), [1, 4, 30]);
    assert.equal(get_night([20, 59], [5, 0]), null);
    assert.equal(get_night([4, 31], [3, 0]), null);
  });

  test("the comeback is the liked or saved video that came up on most days", () => {
    const [ad, song, joke] = [1, 2, 3].map((month) => create_link(at(2026, month, 1))) as [string, string, string];
    const views = [
      ...repeat(ad, [1, 2, 3, 4, 5, 6, 7]),
      ...repeat(joke, [1, 1, 1, 1, 1, 2, 2]),
      ...repeat(song, [3, 10, 20]),
    ];
    const keep = (link: string) => [{ time: at(2026, 11, 2, 21), link }];
    const get_comeback = (person: Person) => read_stats({ views, ...person })?.watch?.comeback;

    const expected = { link: song, days: 3, first: at(2026, 11, 3, 20, 30), last: at(2026, 11, 20, 20, 30) };
    const likes = [...keep(joke), ...keep(song)];
    assert.deepEqual(get_comeback({ likes }), { ...expected, is_liked: true });
    assert.deepEqual(get_comeback({ likes: keep(joke), saves: keep(song) }), { ...expected, is_liked: false });
    assert.equal(get_comeback({ likes: keep(joke) }), null);
    assert.equal(get_comeback({}), null);

    const over_midnight = [...repeat(joke, [1, 2], 23), ...repeat(joke, [2, 3], 1)];
    assert.equal(get_comeback({ views: over_midnight, likes: keep(joke) }), null);
    assert.equal(
      get_comeback({ views: [...views, ...repeat(joke, [24, 25])], likes })?.link,
      joke,
      "also when it ties later",
    );
  });

  test("video ages: layers, median, and what is no age", () => {
    const shown = at(2026, 12, 1, 20);
    const ages = [-2 * MINUTE, -30 * SECOND, 23 * HOUR, DAY, 7 * DAY, 30 * DAY, 365 * DAY];
    const { age } = get_watch([
      ...ages.map((video_age, index) => ({ time: shown + index, link: create_link(shown - video_age) })),
      { time: shown, link: "https://www.tiktok.com/@someone/live" },
      { time: shown, link: "" },
    ]);
    assert.equal(age.dated, 6);
    assert.equal(age.share_dated, 6 / 8);
    assert.deepEqual(age.layers, [2, 1, 1, 1, 1]);
    assert.equal(age.median, 4 * DAY);
  });

  test("the oldest video is one that stayed for 10 seconds to 10 minutes", () => {
    const get_oldest_year = (seconds: number) => {
      const shown = at(2026, 12, 1, 20);
      const { oldest } = get_watch([
        { time: shown - 20 * SECOND, link: create_link(at(2020, 6, 1)) },
        { time: shown, link: create_link(at(2018, 6, 1)) },
        { time: shown + seconds * SECOND, link: create_link(at(2016, 6, 1)) },
      ]).age;
      return oldest && new Date(oldest.time).getFullYear();
    };
    assert.deepEqual([9, 10, 599, 600].map(get_oldest_year), [2020, 2018, 2018, 2020]);
  });

  test("an old video that was skipped at first and stayed on later is the oldest one stayed on", () => {
    const classic = create_link(at(2018, 6, 1));
    const shown = at(2026, 12, 1, 20);
    const { oldest } = get_watch([
      { time: shown, link: classic },
      { time: shown + 2 * SECOND, link: create_link(at(2026, 6, 1)) },
      { time: shown + 30 * SECOND, link: classic },
      { time: shown + 90 * SECOND, link: create_link(at(2026, 7, 1)) },
    ]).age;
    assert.equal(oldest?.link, classic);
  });
});

describe("likes", () => {
  test("the ratio is different videos for each like inside the period", () => {
    const views = scroll({ days: 30, per_day: 10 });
    const before = [{ time: at(2021, 3, 3, 12), link: "https://www.tiktok.com/old" }];
    const likes = read_stats({ views: [...views, ...views], likes: [...like(views, 20), ...before] })?.likes;
    assert.equal(likes?.count, 20);
    assert.equal(likes.ratio, 15);
    assert.deepEqual(likes.oldest, before[0]);
  });

  test("the year with the most is named when it is clearly ahead of two others", () => {
    const get_best_year = (counts: Record<number, number>) => {
      const likes = Object.entries(counts).flatMap(([year, count]) =>
        times(count, (index) => ({ time: at(Number(year), 5, 1, 12) + index * MINUTE, link: create_link(0) })),
      );
      return read_stats({ views: scroll({ days: 30 }), likes })?.likes?.best_year;
    };
    assert.deepEqual(get_best_year({ 2023: 20, 2024: 60, 2025: 50 }), { year: 2024, count: 60 });
    assert.equal(get_best_year({ 2023: 20, 2024: 60, 2025: 58 }), null);
    assert.equal(get_best_year({ 2023: 5, 2024: 40, 2025: 10 }), null);
    assert.equal(get_best_year({ 2024: 60, 2025: 20 }), null);
  });

  test("a heart's delay counts from the latest time the video came up, from 20 hearts on", () => {
    const views = scroll({ days: 30, per_day: 1 });
    const again = views.map(({ time, link }) => ({ time: time + 4 * MINUTE, link }));
    const get_seconds = (count: number, delay: number) =>
      read_stats({ views: [...views, ...again], likes: like(again, count, delay) })?.likes?.seconds;
    assert.equal(get_seconds(19, 7), null);
    assert.equal(get_seconds(20, 7), 7);
    assert.equal(get_seconds(20, 0), 0);
    assert.equal(get_seconds(20, 601), null);
    assert.equal(get_seconds(20, -60), 180);
  });
});

describe("comments", () => {
  const get_emoji = (...texts: string[]) => {
    const comments = read_stats({
      comments: texts.map((text, index) => ({ time: at(2026, 12, 1, 12, index), text })),
    })?.comments;
    return comments?.emoji.map(({ glyph, comments: count }) => `${glyph} ${count}`);
  };

  test("an emoji counts once for each comment, and the one used last wins a tie", () => {
    assert.deepEqual(get_emoji("💀💀💀💀💀", "😭", "😭 ok"), ["😭 2", "💀 1"]);
    assert.deepEqual(get_emoji("💀", "😭"), ["😭 1", "💀 1"]);
    assert.deepEqual(get_emoji("😭 💀", "💀", "😭", "🙏", "💀"), ["💀 3", "😭 2", "🙏 1"]);
  });

  test("sequences are one emoji, and skin tones don't matter", () => {
    assert.deepEqual(get_emoji("👨‍👩‍👧‍👦"), ["👨‍👩‍👧‍👦 1"]);
    assert.deepEqual(get_emoji("👍🏽", "👍🏿", "👍"), ["👍 3"]);
    assert.deepEqual(get_emoji("🇩🇪🇫🇷"), ["🇩🇪 1", "🇫🇷 1"]);
    assert.deepEqual(get_emoji("🏳️‍🌈"), ["🏳️‍🌈 1"]);
    assert.deepEqual(get_emoji("\u2764", "\u2764\uFE0F"), ["\u2764\uFE0F 2"]);
  });

  test("the emoji form of a heart wins over the plain character in the same comment too", () => {
    assert.deepEqual(get_emoji("\u2764\uFE0F and \u2764"), ["\u2764\uFE0F 1"]);
  });

  test("digits and signs are no emoji", () => {
    assert.deepEqual(get_emoji("1️⃣ #️⃣ *️⃣ © ®️ ™ 5 🇩"), []);
    const comments = read_stats({ comments: [{ time: at(2026, 12, 1), text: "© 2026 1️⃣" }] })?.comments;
    assert.deepEqual([comments?.count, comments?.with_emoji], [1, 0]);
  });

  test("the creator is the one most comments are on, from 3 on, and never the person", () => {
    const get_creator = (...names: (string | undefined)[]) =>
      read_stats({
        username: "me",
        comments: names.map((on, index) => ({ time: at(2026, 12, 1, 12, index), text: "ok", on })),
      })?.comments?.creator;
    assert.deepEqual(get_creator("a.b_c", "x", "a.b_c", "a.b_c", "x"), { username: "a.b_c", comments: 3 });
    assert.equal(get_creator("a", "b", "a", "b", "a", "b"), null);
    assert.equal(get_creator("a", "a", "b", "b"), null);
    assert.equal(get_creator("me", "me", "me", undefined, undefined, undefined), null);
  });

  test("a repeated comment is the same words 3 times, not only emoji", () => {
    const get_repeated = (...texts: string[]) =>
      read_stats({ comments: texts.map((text, index) => ({ time: at(2026, 12, 1, 12, index), text })) })?.comments
        ?.repeated;
    assert.deepEqual(get_repeated("So true", "so  TRUE ", "ok", "so true", "ok"), { text: "So true", count: 3 });
    assert.equal(get_repeated("ok", "ok"), null);
    assert.equal(get_repeated("😭", "😭", "😭", "!!", "!!", "!!", "", "", ""), null);
    assert.deepEqual(get_repeated("かわいい", "かわいい", "かわいい"), { text: "かわいい", count: 3 });
  });

  test("a comment that only tags a friend isn't one, so no friend's name is on screen unasked", () => {
    const comments = times(12, (index) => ({ time: at(2026, 12, 1, 12, index), text: "@best.friend" }));
    assert.equal(read_stats({ comments })?.comments?.repeated, null);
  });

  test("the oldest one with words is kept, also from before the period", () => {
    const views = scroll();
    const comments = [
      { time: at(2021, 5, 16), text: " hello " },
      { time: at(2021, 5, 15), text: "  " },
      { time: at(2026, 12, 1), text: "later" },
    ];
    const facts = read_stats({ views, comments })?.comments;
    assert.deepEqual(facts?.oldest, { time: at(2021, 5, 16), text: "hello" });
    assert.equal(facts.count, 1);
  });
});

describe("searches", () => {
  test("rank by days, then searches, then the latest, whatever the spelling", () => {
    const search = (term: string, ...days: number[]) => days.map((day) => ({ time: at(2026, 11, day, 12), term }));
    const searches = [
      ...search("easy pasta", 1, 2),
      ...search("  Easy   PASTA ", 3),
      ...search("c++ (beginner)", 4, 4, 4, 4, 4),
      ...search("one day, later", 6),
      ...search("one day", 5),
      ...search("", 7, 8, 9, 10, 11),
    ];
    const facts = read_stats({ views: scroll({ days: 60, per_day: 1 }), searches })?.searches;
    assert.equal(facts?.count, 15);
    assert.deepEqual(facts.top, [
      { term: "Easy PASTA", days: 3 },
      { term: "c++ (beginner)", days: 1 },
      { term: "one day, later", days: 1 },
      { term: "one day", days: 1 },
    ]);
  });

  test("the first and the latest are the ones inside the period that have words", () => {
    const at_days: [number, string][] = [
      [20, "latest"],
      [21, " "],
      [2, "first"],
      [1, ""],
      [9, "between"],
    ];
    const searches = at_days.map(([day, term]) => ({ time: at(2026, 11, day, 12), term }));
    const before = { time: at(2026, 1, 1), term: "long ago" };
    const facts = read_stats({ views: scroll({ days: 60, per_day: 1 }), searches: [before, ...searches] })?.searches;
    assert.deepEqual([facts?.first, facts?.latest], ["first", "latest"]);
  });

  test("two searches in one night are on one day", () => {
    const searches = [23, 25].map((hour) => ({ time: at(2026, 12, 1, hour), term: "pasta" }));
    assert.equal(read_stats({ views: scroll(), searches })?.searches?.top[0]?.days, 1);
  });
});

describe("chats", () => {
  test("only those in which both sides wrote 5 messages count", () => {
    const chats = {
      ann: chat("ann", "me", { messages: 10, videos: 5 }),
      bob: chat("bob", "me", { messages: 9, videos: 9 }),
      shop: times(50, () => ({ time: at(2026, 12, 1), from: "shop", content: "Sale!" })),
    };
    assert.deepEqual(read_stats({ username: "me", chats })?.chats, {
      chats: 1,
      chats_with_videos: 1,
      messages: 10,
      videos_received: 3,
      videos_sent: 2,
      most_sent: { day: get_story_day(at(2026, 12, 1, 18)), count: 2 },
      top: { username: "ann", messages: 10 },
    });
  });

  test("the day with the most videos sent, unless two are level", () => {
    const send = (...days: number[]) => {
      const sent = days.map((day) => ({
        time: at(2026, 11, day, 12),
        from: "me",
        content: create_link(at(2026, 1, 1)),
      }));
      const answers = times(5, (index) => ({ time: at(2026, 11, 5, 13, index), from: "ann", content: "ok" }));
      return read_stats({ username: "me", chats: { ann: [...sent, ...answers] } })?.chats?.most_sent;
    };
    assert.deepEqual(send(3, 3, 4, 5, 5, 5), { day: get_story_day(at(2026, 11, 5, 12)), count: 3 });
    assert.equal(send(3, 3, 4, 5, 5), null);
  });

  test("knows who wrote what after the person renamed their account, and with odd names", () => {
    for (const friend of ["a.b", "a+b(c", "$&", "Chat History with", "x:", "ann:y"]) {
      const chats = { [friend]: chat(friend, "my_old_name", { messages: 30, videos: 21 }) };
      const facts = read_stats({ username: "my_new_name", chats })?.chats;
      assert.deepEqual([facts?.videos_received, facts?.videos_sent], [11, 10], friend);
      assert.equal(facts?.top?.username, friend);
    }
  });

  test("in a group the person's own messages are the ones with their name", () => {
    const messages = ["ann", "bob", "me"].flatMap((name) => chat(name, name, { messages: 6 }));
    const facts = read_stats({ username: "me", chats: { "Film club": messages } })?.chats;
    assert.deepEqual([facts?.chats, facts?.messages], [1, 18]);
  });

  test("the top chat has the most messages, the latest on a tie, and may have no name", () => {
    const get_top = (chats: Person["chats"]) => read_stats({ username: "me", chats })?.chats?.top;
    const early = { messages: 20, from: at(2026, 11, 1) };
    const late = { messages: 20, from: at(2026, 11, 2) };
    assert.equal(get_top({ b: chat("b", "me", late), a: chat("a", "me", early) })?.username, "b");
    assert.equal(get_top({ a: chat("a", "me", early), b: chat("b", "me", late) })?.username, "b");
    assert.equal(get_top({ "": chat("", "me", early) }), null);
  });
});

test("shares are compared with the videos of the last 180 days, as far as TikTok keeps them", () => {
  const views = scroll({ days: 300, per_day: 2 });
  const shares = [at(2026, 12, 1), at(2026, 6, 8, 12), at(2026, 6, 5, 12)];
  const { count, videos } = read_stats({ views, shares })!.shares!;
  assert.deepEqual([count, videos], [2, 360]);
});

test("a part the file doesn't have is null, an empty list is 0", () => {
  const views = scroll();
  const empty = read_stats({
    views,
    likes: [],
    comments: [],
    searches: [],
    chats: {},
    saves: [],
    shares: [],
    posts: [],
  });
  assert.equal(empty?.likes?.count, 0);
  assert.equal(empty.likes.ratio, null);
  assert.equal(empty.comments?.count, 0);
  assert.equal(empty.searches?.count, 0);
  assert.equal(empty.chats?.chats, 0);
  assert.deepEqual([empty.saves, empty.shares?.count, empty.posts], [0, 0, 0]);

  const without = read_stats({ views });
  for (const part of ["likes", "comments", "searches", "chats", "saves", "shares", "posts", "username"] as const) {
    assert.equal(without?.[part], null, part);
  }
});

test("a story day starts at 5 AM", () => {
  const day = Date.UTC(2026, 6, 1) / DAY;
  assert.equal(get_story_day(at(2026, 7, 1, 4, 59, 59)), day - 1);
  assert.equal(get_story_day(at(2026, 7, 1, 5)), day);
  assert.equal(get_story_day(at(2026, 7, 2, 4, 59, 59)), day);
});

test("reads a very large file", (context) => {
  const views = scroll({ days: 450, per_day: 600, seconds: 6, hour: 18 }).reverse();
  const sections = validate_sections(create_export({ views, likes: like(views, 9_000) }));
  const start = performance.now();
  const stats = calculate_story_stats(sections, NOW);
  context.diagnostic(`${views.length} videos in ${Math.round(performance.now() - start)} ms`);
  assert.equal(stats?.watch?.count, 365 * 600);
  assert.equal(stats.likes?.count, 9_000);
});
