import { is_plausible_time, parse_export_date } from "@/lib/export_date";

/**
 * The app's number and date formats. Every count, decimal, date and relative time shown in the dashboard goes through
 * these helpers, so the same value reads the same way everywhere (en-US, tabular-friendly output).
 */

const count_formatter = new Intl.NumberFormat("en-US");
const decimal_formatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const date_formatters = {
  medium: new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }),
  long: new Intl.DateTimeFormat("en-US", { dateStyle: "long" }),
};
const hour_cycle = does_clock_have_12_hours() ? "h12" : "h23";
const time_formatter = new Intl.DateTimeFormat("en-US", { timeStyle: "short", hourCycle: hour_cycle });
const date_time_formatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  hourCycle: hour_cycle,
});
const month_formatter = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const period_formatter = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });
const weekday_date_formatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const relative_formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const MONTH_ABBREVIATIONS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
export type Date_Input = Date | string | number;

/** Dates and numbers are in English like the rest of the site; only the clock follows the visitor's settings. */
export function does_clock_have_12_hours() {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12 ?? true;
}

/** A whole count with thousands separators: 2997 → "2,997". Numeric strings are accepted; other strings pass through. */
export function format_count(value: number | string): string {
  const number = to_number(value);
  return number === null ? String(value) : count_formatter.format(number);
}

/** At most one decimal: 1012.63 → "1,012.6", 2 → "2". */
export function format_decimal(value: number | string): string {
  const number = to_number(value);
  return number === null ? String(value) : decimal_formatter.format(number);
}

/** A formatted count with the noun that fits it: (1, "post", "posts") → "1 post", (2997, ...) → "2,997 posts". */
export function pluralize(count: number, one: string, many: string): string {
  return `${format_count(count)} ${count === 1 ? one : many}`;
}

/**
 * Parses the export's date strings ("2026-12-04 01:09:45", the same with " UTC", "06-Sep-1976", ISO), or returns null.
 * TikTok writes times in UTC, mostly without saying so, and `new Date(text)` would read those as local time.
 */
export function to_date(value: Date_Input): Date | null {
  const date = value instanceof Date ? new Date(value.getTime()) : parse_date_value(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "Dec 4, 2026" (or "December 4, 2026" with `style: "long"`); unreadable input is returned as it came. */
export function format_date(value: Date_Input, style: "medium" | "long" = "medium"): string {
  const date = to_date(value);
  return date ? date_formatters[style].format(date) : String(value);
}

/** "1:09 AM"; unreadable input is returned as it came. */
export function format_time(value: Date_Input): string {
  const date = to_date(value);
  return date ? time_formatter.format(date) : String(value);
}

/** "Dec 4, 2026, 1:09 AM"; unreadable input is returned as it came. */
export function format_date_time(value: Date_Input): string {
  const date = to_date(value);
  return date ? date_time_formatter.format(date) : String(value);
}

/** "Sat, Sep 12, 2026". */
export function format_weekday_date(value: Date_Input): string {
  const date = to_date(value);
  return date ? weekday_date_formatter.format(date) : String(value);
}

/** The days a range spans: "Jun 8 – Dec 3, 2026", or one date when both ends are on the same day. */
export function format_day_range(start: Date_Input, end: Date_Input): string {
  const start_date = to_date(start);
  const end_date = to_date(end);
  return start_date && end_date ? date_formatters.medium.formatRange(start_date, end_date) : "";
}

/** "8:30 – 11:49 PM", "11:20 PM – 1:05 AM" when the half of the day differs, or "20:30 – 23:49". */
export function format_time_range(start: Date_Input, end: Date_Input): string {
  const start_text = format_time(start);
  const end_text = format_time(end);
  const is_same_half = hour_cycle === "h12" && start_text.slice(-2) === end_text.slice(-2);
  return `${is_same_half ? start_text.slice(0, -2).trim() : start_text} – ${end_text}`;
}

/** An hour of the day, 0 to 23: 21 → "9 PM" or "21:00". */
export function format_hour(hour: number): string {
  if (hour_cycle === "h23") return `${String(hour).padStart(2, "0")}:00`;
  return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
}

/**
 * A length of time in full minutes: "45 min", "2 h", "3 h 19 min"; from 10 hours on only the hours: "121 h". A number
 * and its unit stay on one line.
 */
export function format_duration(milliseconds: number): string {
  const minutes = Math.floor(milliseconds / MINUTE);
  if (minutes < 1) return "under 1 min";
  if (minutes < 60) return `${minutes} min`;
  if (minutes >= 600) return `${format_count(Math.round(milliseconds / HOUR))} h`;
  const hours = `${Math.floor(minutes / 60)} h`;
  return minutes % 60 === 0 ? hours : `${hours} ${minutes % 60} min`;
}

/** Like `format_duration`, to the nearest minute: an estimate of 16.6 minutes is "17 min". */
export function format_estimate(milliseconds: number): string {
  return format_duration(milliseconds < MINUTE ? milliseconds : Math.round(milliseconds / MINUTE) * MINUTE);
}

/** "December 2026". */
export function format_month(value: Date_Input): string {
  const date = to_date(value);
  return date ? month_formatter.format(date) : String(value);
}

/** The months a range spans: "Nov 2025 – Nov 2026", or "Nov 2026" when both ends share a month. */
export function format_period(start: Date_Input, end: Date_Input): string {
  const start_date = to_date(start);
  const end_date = to_date(end);
  if (!start_date || !end_date) return "";
  const [first, last] = start_date <= end_date ? [start_date, end_date] : [end_date, start_date];
  return period_formatter.formatRange(first, last);
}

/**
 * The period a list of dates spans ("Nov 2025 – Nov 2026"); none gives "". Unreadable dates are skipped, and so are
 * those that can't be right (`is_plausible_time`).
 */
export function format_period_of(values: Iterable<Date_Input>): string {
  const now = Date.now();
  let first: Date | null = null;
  let last: Date | null = null;
  for (const value of values) {
    const date = to_date(value);
    if (!date || !is_plausible_time(date.getTime(), now)) continue;
    if (!first || date < first) first = date;
    if (!last || date > last) last = date;
  }
  return first && last ? format_period(first, last) : "";
}

/** "now", "5 minutes ago", "yesterday", "last week", "2 weeks ago", "last month", "3 years ago". */
export function format_relative(value: Date_Input, now: Date = new Date()): string {
  const date = to_date(value);
  if (!date) return "";

  const difference = date.getTime() - now.getTime();
  const distance = Math.abs(difference);
  if (distance < MINUTE) return relative_formatter.format(Math.trunc(difference / SECOND), "second");
  if (distance < HOUR) return relative_formatter.format(Math.trunc(difference / MINUTE), "minute");
  if (distance < DAY) return relative_formatter.format(Math.trunc(difference / HOUR), "hour");

  const days = calendar_days_between(now, date);
  const sign = Math.sign(days);
  const whole_days = Math.abs(days);
  if (whole_days < 7) return relative_formatter.format(days, "day");
  if (whole_days < 30) return relative_formatter.format(sign * Math.floor(whole_days / 7), "week");
  if (whole_days < 365) return relative_formatter.format(sign * Math.floor(whole_days / 30), "month");
  return relative_formatter.format(sign * Math.floor(whole_days / 365), "year");
}

function to_number(value: number | string) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const trimmed = value.replaceAll(",", "").trim();
  if (trimmed === "") return null;
  const number = Number(trimmed);
  return Number.isFinite(number) ? number : null;
}

function parse_date_value(value: string | number) {
  if (typeof value === "number") return new Date(value);

  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return new Date(`${trimmed}T00:00:00`);

  const day_month_year = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(trimmed);
  if (day_month_year) {
    const [, day = "", month = "", year = ""] = day_month_year;
    const month_index = MONTH_ABBREVIATIONS.indexOf(month.toLowerCase());
    return month_index === -1 ? new Date(Number.NaN) : new Date(Number(year), month_index, Number(day));
  }

  return new Date(parse_export_date(trimmed));
}

function calendar_days_between(from: Date, to: Date) {
  const from_day = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const to_day = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((to_day - from_day) / DAY);
}
