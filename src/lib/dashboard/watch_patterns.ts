import { BREAK, get_story_day } from "@/stores/story/calculate_story_stats";
import type { Watch_Gap } from "@/stores/types";
import { day_to_date } from "./calendar_day";
import type { Watch_View } from "./watch_views";

export type Watch_Total = { videos: number; estimated_ms: number };

export type Watch_Month = Watch_Total & {
  year: number;
  /** 0 to 11. */
  month: number;
  /** Days of this month between the first and the last video of the history. */
  days: number;
  videos_per_day: number;
};

export type Watch_Weekday = Watch_Total & {
  /** 0 is Sunday. */
  weekday: number;
  /** How many of these weekdays lie between the first and the last video of the history. */
  days: number;
  videos_per_day: number;
};

export type Watch_Day = Watch_Total & { day: number };

export type Watch_Sitting = { start: number; end: number; videos: number };

/** The longest run of days, the latest one when several are as long. `times` is how many are as long. */
export type Day_Run = { days: number; first_day: number; last_day: number; times: number };

/** When somebody watched. Days, and so months and weekdays, run from 5 AM to 5 AM; hours are those of the clock. */
export type Watch_Patterns = {
  total: Watch_Total;
  first_day: number;
  last_day: number;
  /** Days from the first to the last one, both included, without those no file covers. */
  days_covered: number;
  months: Watch_Month[];
  /** One entry per hour of the day, from midnight. */
  hours: Watch_Total[];
  weekdays: Watch_Weekday[];
  /** Days with at least one video, oldest first. */
  days: Watch_Day[];
  /** Oldest first. */
  sittings: Watch_Sitting[];
  longest_streak: Day_Run;
  /** Days without a video between two days with one. */
  longest_break: Day_Run | null;
};

const SECOND = 1000;

const BURST_SIZE = 5;
const BURST_SPAN = 10 * SECOND;

const cache = new WeakMap<Watch_View[], Watch_Patterns>();

/** `views` is what `get_watch_views` returns, and `gaps` are the store's; without any views, there is nothing to say. */
export function get_watch_patterns(views: Watch_View[], gaps: Watch_Gap[] = []): Watch_Patterns | null {
  const cached = cache.get(views);
  if (cached) return cached;

  const newest = views[0];
  const oldest = views.at(-1);
  if (!newest || !oldest) return null;

  const days = count_days(views);
  const covered_days = list_covered_days(oldest.day, newest.day, gaps);
  const day_numbers = days.map((day) => day.day);
  const patterns: Watch_Patterns = {
    total: add_up(views),
    first_day: oldest.day,
    last_day: newest.day,
    days_covered: covered_days.length,
    months: count_months(days, covered_days),
    hours: count_hours(views),
    weekdays: count_weekdays(days, covered_days),
    days,
    sittings: find_sittings(views),
    longest_streak: find_longest_run(find_streaks(day_numbers)) ?? {
      days: 1,
      first_day: oldest.day,
      last_day: oldest.day,
      times: 1,
    },
    longest_break: find_longest_run(find_breaks(day_numbers, new Set(covered_days))),
  };

  cache.set(views, patterns);
  return patterns;
}

function add_up(entries: Iterable<{ estimated_ms: number }>): Watch_Total {
  const total = { videos: 0, estimated_ms: 0 };
  for (const entry of entries) {
    total.videos += 1;
    total.estimated_ms += entry.estimated_ms;
  }
  return total;
}

function count_days(views: Watch_View[]): Watch_Day[] {
  const days: Watch_Day[] = [];
  let current: Watch_Day | undefined;
  for (const view of views) {
    if (current?.day !== view.day) {
      current = { day: view.day, videos: 0, estimated_ms: 0 };
      days.push(current);
    }
    current.videos += 1;
    current.estimated_ms += view.estimated_ms;
  }
  return days.reverse();
}

function list_covered_days(first_day: number, last_day: number, gaps: Watch_Gap[]): number[] {
  const ranges = gaps.map(({ last_before, first_after }) => [get_story_day(last_before), get_story_day(first_after)]);
  return Array.from({ length: last_day - first_day + 1 }, (_, index) => first_day + index).filter(
    (day) => !ranges.some(([start = 0, end = 0]) => day > start && day < end),
  );
}

function count_months(days: Watch_Day[], covered_days: number[]): Watch_Month[] {
  const days_with_videos = new Map(days.map((day) => [day.day, day]));
  const months: Watch_Month[] = [];
  for (const day of covered_days) {
    const date = day_to_date(day);
    let month = months.at(-1);
    if (month?.month !== date.getMonth() || month.year !== date.getFullYear()) {
      month = {
        year: date.getFullYear(),
        month: date.getMonth(),
        days: 0,
        videos: 0,
        estimated_ms: 0,
        videos_per_day: 0,
      };
      months.push(month);
    }
    month.days += 1;
    month.videos += days_with_videos.get(day)?.videos ?? 0;
    month.estimated_ms += days_with_videos.get(day)?.estimated_ms ?? 0;
  }
  for (const month of months) month.videos_per_day = month.videos / month.days;
  return months;
}

function count_hours(views: Watch_View[]): Watch_Total[] {
  const hours = Array.from({ length: 24 }, (): Watch_Total => ({ videos: 0, estimated_ms: 0 }));
  for (const view of views) {
    const hour = hours[new Date(view.time).getHours()];
    if (!hour) continue;
    hour.videos += 1;
    hour.estimated_ms += view.estimated_ms;
  }
  return hours;
}

function count_weekdays(days: Watch_Day[], covered_days: number[]): Watch_Weekday[] {
  const weekdays = Array.from({ length: 7 }, (_, weekday): Watch_Weekday => ({
    weekday,
    days: 0,
    videos: 0,
    estimated_ms: 0,
    videos_per_day: 0,
  }));
  for (const day of covered_days) {
    const weekday = weekdays[get_weekday(day)];
    if (weekday) weekday.days += 1;
  }
  for (const day of days) {
    const weekday = weekdays[get_weekday(day.day)];
    if (!weekday) continue;
    weekday.videos += day.videos;
    weekday.estimated_ms += day.estimated_ms;
  }
  for (const weekday of weekdays) weekday.videos_per_day = weekday.days > 0 ? weekday.videos / weekday.days : 0;
  return weekdays;
}

/** 1970-01-01 was a Thursday. */
function get_weekday(day: number) {
  return (((day + 4) % 7) + 7) % 7;
}

/**
 * A break ends a sitting. Some entries are logged many at a time, within seconds, which nobody can
 * have watched one by one; those and repeats within the same second don't count as videos of a sitting.
 */
function find_sittings(views: Watch_View[]): Watch_Sitting[] {
  const times = views.map((view) => view.time).reverse();
  const is_burst = mark_bursts(times);
  const sittings: Watch_Sitting[] = [];
  let current: Watch_Sitting | undefined;
  for (const [index, time] of times.entries()) {
    const is_repeat = current?.end === time;
    if (!current || time - current.end >= BREAK) {
      current = { start: time, end: time, videos: 0 };
      sittings.push(current);
    }
    current.end = time;
    if (!is_burst[index] && !is_repeat) current.videos += 1;
  }
  return sittings.filter((sitting) => sitting.videos > 0);
}

function mark_bursts(times: number[]): Uint8Array {
  const marks = new Uint8Array(times.length);
  for (let index = 0; index + BURST_SIZE <= times.length; index += 1) {
    const span = (times[index + BURST_SIZE - 1] ?? 0) - (times[index] ?? 0);
    if (span <= BURST_SPAN) marks.fill(1, index, index + BURST_SIZE);
  }
  return marks;
}

function find_streaks(days: number[]): { first_day: number; last_day: number }[] {
  const streaks: { first_day: number; last_day: number }[] = [];
  for (const day of days) {
    const current = streaks.at(-1);
    if (current && day === current.last_day + 1) current.last_day = day;
    else streaks.push({ first_day: day, last_day: day });
  }
  return streaks;
}

function find_breaks(days: number[], covered_days: Set<number>): { first_day: number; last_day: number }[] {
  const breaks: { first_day: number; last_day: number }[] = [];
  let previous: number | undefined;
  for (const day of days) {
    if (previous !== undefined && covered_days.has(previous + 1) && day > previous + 1)
      breaks.push({ first_day: previous + 1, last_day: day - 1 });
    previous = day;
  }
  return breaks;
}

function find_longest_run(runs: { first_day: number; last_day: number }[]): Day_Run | null {
  return runs.reduce<Day_Run | null>((longest, run) => {
    const days = run.last_day - run.first_day + 1;
    if (longest && days < longest.days) return longest;
    return { ...run, days, times: longest?.days === days ? longest.times + 1 : 1 };
  }, null);
}
