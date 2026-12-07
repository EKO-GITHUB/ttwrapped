import { does_clock_have_12_hours, format_count } from "@/lib/format";
import { DAY } from "@/stores/story/calculate_story_stats";
import { Story_Stats, Voice } from "@/stores/story/story_types";

export const DAY_PART_NAMES = ["Mornings", "Afternoons", "Evenings", "Nights"];

const PARTS_12_HOURS = ["5 and 11 AM", "11 AM and 5 PM", "5 and 11 PM", "11 PM and 5 AM"];
const PARTS_24_HOURS = ["05:00 and 11:00", "11:00 and 17:00", "17:00 and 23:00", "23:00 and 05:00"];

export function format_clock(time: number) {
  const options: Intl.DateTimeFormatOptions = does_clock_have_12_hours()
    ? { hour: "numeric", minute: "2-digit" }
    : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  return new Intl.DateTimeFormat("en-US", options).format(time).replace(/\s/g, "\u00A0");
}

/** "5 and 11 PM" or "17:00 and 23:00". */
export function format_part_span(part: number) {
  return (does_clock_have_12_hours() ? PARTS_12_HOURS : PARTS_24_HOURS)[part]!;
}

/** "9 to 10 PM", "11 PM to midnight" or "21:00 to 22:00". */
export function format_hour_span(hour: number) {
  const next = (hour + 1) % 24;
  if (!does_clock_have_12_hours()) return [hour, next].map((h) => `${String(h).padStart(2, "0")}:00`).join(" to ");
  const is_same_half = hour < 12 === next < 12;
  return `${name_hour(hour, !is_same_half || hour === 0)} to ${name_hour(next, true)}`;
}

function name_hour(hour: number, has_half: boolean) {
  if (hour === 0) return "midnight";
  if (hour === 12) return "noon";
  return has_half ? `${hour % 12} ${hour < 12 ? "AM" : "PM"}` : String(hour % 12);
}

/** 0 is Monday. */
export function format_weekday(weekday: number) {
  return format_day(weekday + 4, { weekday: "long" });
}

/** A story day as text; the day is already local, so it is written as if it were UTC. */
export function format_day(day: number, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(day * DAY);
}

export function format_moment(time: number, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", options).format(time);
}

/** "Jun 7 to Dec 3, 2026", "Dec 4, 2025 to Dec 3, 2026" or "Dec 3, 2026". */
export function format_story_period({ period }: Story_Stats) {
  const end = format_day(period.end_day, { month: "short", day: "numeric", year: "numeric" });
  if (period.start_day === period.end_day) return end;
  const start = format_day(period.start_day, {
    month: "short",
    day: "numeric",
    ...with_year(period.start_day, period),
  });
  return `${start} to ${end}`;
}

/** "June 7", with the year when the period began in an earlier one than it ended. */
export function format_start({ period }: Story_Stats) {
  return format_day(period.start_day, { month: "long", day: "numeric", ...with_year(period.start_day, period) });
}

/** The first day of every calendar month the period touches. */
export function get_months({ start_day, end_day }: Story_Stats["period"]) {
  const months: number[] = [];
  const date = new Date(start_day * DAY);
  date.setUTCDate(1);
  for (; date.getTime() / DAY <= end_day; date.setUTCMonth(date.getUTCMonth() + 1)) months.push(date.getTime() / DAY);
  return months;
}

/** Adds the year to a date that isn't in the last year of the period. */
export function with_year(day: number, period: Story_Stats["period"]): Intl.DateTimeFormatOptions {
  return get_year(day) === get_year(period.end_day) ? {} : { year: "numeric" };
}

/** Keeps "March 3, 2021" and "3 h 19 min" on one line. */
export function keep_numbers_together(text: string) {
  return text.replace(
    /(\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*|\d h|\d\u00A0h) (?=\d)|(\d,) (?=\d{4}\b)/g,
    "$1$2\u00A0",
  );
}

/** Whole numbers out of 100 for a share. */
export function format_share(part: number, whole: number) {
  return `${format_count(Math.round((100 * part) / whole))} of every 100`;
}

/** The screen says "you", pictures people share say "I". */
export function subject(voice: Voice) {
  return voice === "me" ? "I" : "You";
}

export function possessive(voice: Voice) {
  return voice === "me" ? "my" : "your";
}

function get_year(day: number) {
  return new Date(day * DAY).getUTCFullYear();
}
