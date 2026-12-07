import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { calculate_video_ages } from "@/lib/dashboard/video_age";
import { get_watch_patterns } from "@/lib/dashboard/watch_patterns";
import { get_watch_views } from "@/lib/dashboard/watch_views";
import { calculate_story_stats } from "@/stores/story/calculate_story_stats";
import { validate_sections } from "@/stores/validate_sections";
import { build_evening_watcher, build_video_link, format_utc } from "./evening_watcher";

process.env.TZ = "America/New_York";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

for (const [name, video_list] of [
  ["somebody who watches in the evening", build_evening_watcher()],
  ["somebody who watches past midnight", build_night_owl()],
] as const) {
  describe(`the story and the dashboard agree about ${name}`, () => {
    const { your_activity, ...sections } = validate_sections({
      "Your Activity": { "Watch History": { VideoList: video_list } },
    });
    const story = calculate_story_stats({ your_activity, ...sections }, Date.now());
    const views = get_watch_views(your_activity!["Watch History"].VideoList);
    const patterns = get_watch_patterns(views)!;
    const watch = story!.watch!;

    test("period, videos and days with videos", () => {
      const { start_day, end_day, days } = story!.period;
      assert.deepEqual([patterns.first_day, patterns.last_day, patterns.days_covered], [start_day, end_day, days]);
      assert.deepEqual([patterns.total.videos, patterns.days.length], [watch.count, watch.days_opened]);
    });

    test("time watched, in all and per day", () => {
      assert.ok(Math.abs(patterns.total.estimated_ms / HOUR - watch.total_hours) < 1e-6);
      const minutes_per_day = patterns.total.estimated_ms / MINUTE / patterns.days.length;
      assert.ok(Math.abs(minutes_per_day - watch.minutes_per_day) < 1e-6);
    });

    test("longest run of days", () => {
      const { first_day, days } = patterns.longest_streak;
      assert.deepEqual([first_day, days], [watch.longest_run.first_day, watch.longest_run.days]);
    });

    test("busiest day", () => {
      const busiest = patterns.days.reduce((best, day) => (day.videos >= best.videos ? day : best));
      assert.deepEqual([busiest.day, busiest.videos], [watch.busiest_day.day, watch.busiest_day.times.length]);
      assert.deepEqual(
        views.filter((view) => view.day === busiest.day).map((view) => view.time),
        watch.busiest_day.times.toReversed(),
      );
    });

    test("age of the videos", () => {
      const ages = calculate_video_ages(views)!;
      assert.deepEqual([ages.videos, ages.median_ms], [watch.age.dated, watch.age.median]);
      assert.deepEqual(
        ages.groups.map((group) => group.videos),
        watch.age.layers,
      );
      assert.deepEqual([ages.oldest?.link, ages.oldest?.uploaded], [watch.age.oldest?.link, watch.age.oldest?.time]);
    });
  });
}

/** From 10:30 PM in New York until after 5 AM, every second day, with short and long gaps, breaks and repeats. */
function build_night_owl() {
  const videos: { Date: string; Link: string }[] = [];
  for (let night = 0; night < 60; night += 2) {
    let time = Date.UTC(2026, 8, 1, 2, 30) + night * DAY;
    for (let index = 0; index < 120 + night; index += 1) {
      const age = ((index * 37 + night * 11) % 900) * DAY + index * MINUTE;
      const link = build_video_link(time - age);
      videos.push({ Date: format_utc(time), Link: index % 17 === 0 ? (videos.at(-1)?.Link ?? link) : link });
      time += [4, 12, 45, 170, 240, 700][(index * 7 + night) % 6]! * 1000;
    }
  }
  return videos.reverse();
}
