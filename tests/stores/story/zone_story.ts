import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import { get_story_day } from "@/stores/story/calculate_story_stats";
import "../../start_in_english";
import {
  DAY,
  HOUR,
  MINUTE,
  SECOND,
  at,
  create_link,
  scroll,
  tell_story,
  tell_story_of,
  tidy,
  times,
  with_locale,
} from "./made_up_people";

/**
 * Run by time_zones.test.ts in a process of its own for each time zone, because a process has only one. Prints what the
 * story makes of the same files there.
 */
export type Zone_Story = {
  /** The story day and part of the day of 2026-07-01 03:30 UTC. */
  same_moment: { day: string; part: number };
  /** Half hours of 2026 that belong to another story day than the clock says. */
  wrong_half_hours: string[];
  /** Someone with a video every half hour of the year. The longest day is the one on which clocks go back. */
  every_half_hour: { days: number; days_opened: number; busiest: string; videos: number };
  night: string;
  /** Whether a heart and a comment count as more than 30 days older than a period that starts on July 1. */
  evening_before: string[];
  next_morning: string[];
  demo: { slides: string[]; characters: string[]; winner: number | null };
};

const same_moment = tell_story({ views: [{ time: Date.UTC(2026, 6, 1, 3, 30), link: "" }] }).stats;
const year = tell_story({
  views: list_half_hours(at(2026, 1, 1, 5), at(2026, 12, 4, 5)).map((time) => ({
    time,
    link: create_link(time - DAY),
  })),
});

const night_out = times(100, (index) => {
  const time = at(2026, 10, 10, 22) + index * 2 * MINUTE;
  return { time, link: create_link(time - DAY) };
});

const story: Zone_Story = {
  same_moment: { day: to_date(same_moment.period.end_day), part: same_moment.watch!.day_parts.indexOf(1) },
  wrong_half_hours: find_wrong_half_hours(),
  every_half_hour: {
    days: year.stats.period.days,
    days_opened: year.stats.watch!.days_opened,
    busiest: to_date(year.stats.watch!.busiest_day.day),
    videos: year.stats.watch!.busiest_day.times.length,
  },
  night: with_locale("en-US", () => tell_story({ views: [...scroll({ days: 90 }), ...night_out] }).say("day")),
  evening_before: describe_oldest(at(2026, 5, 31, 22)),
  next_morning: describe_oldest(at(2026, 6, 1, 7)),
  demo: tell_demo(),
};
console.log(JSON.stringify(story));

function to_date(day: number) {
  return new Date(day * DAY).toISOString().slice(0, 10);
}

function list_half_hours(start: number, end: number) {
  return times((end - start) / (HOUR / 2), (index) => start + (index * HOUR) / 2);
}

function find_wrong_half_hours() {
  return list_half_hours(at(2026, 1, 1), at(2027, 1, 1))
    .filter((time) => {
      const date = new Date(time);
      const day = date.getHours() < 5 ? date.getDate() - 1 : date.getDate();
      return get_story_day(time) !== Date.UTC(2026, date.getMonth(), day) / DAY;
    })
    .map((time) => new Date(time).toISOString());
}

function describe_oldest(time: number) {
  const comments = [{ time, text: "hi" }, ...times(5, (index) => ({ time: at(2026, 8, 1 + index, 12), text: "💀" }))];
  const views = scroll({ days: 156, per_day: 2 });
  const likes = [
    { time, link: create_link(time - DAY) },
    { time: views[9]!.time + 3 * SECOND, link: views[9]!.link },
  ];
  const { copy, uncover } = tell_story({ views, likes, comments });
  return [...(copy("likes").below ?? []).map(tidy), ...uncover("comments")].filter((text) => text.includes("oldest"));
}

function tell_demo() {
  const { slides, characters, stats } = tell_story_of(generate_demo_data(), Date.now());
  return { slides, characters, winner: stats.watch?.winner ?? null };
}
