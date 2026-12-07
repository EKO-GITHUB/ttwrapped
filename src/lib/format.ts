import { FALLBACK_LOCALE } from "@/i18n/languages";
import { get_locale, is_rtl, t } from "@/i18n/texts";
import { is_plausible_time, parse_export_date } from "@/lib/export_date";
import { Date_Format, create_date_format, format_relative_time } from "@/lib/hausa_dates";

/**
 * The app's number and date formats. Every count, decimal, date and relative time goes through these helpers, so the same
 * value reads the same way everywhere, in the language of the page.
 */

const date_formats = new Map<string, Date_Format>();
const number_formats = new Map<string, Intl.NumberFormat>();

const TIME_PARTS = new Set(["hour", "minute", "dayPeriod"]);
const DATE_STYLES = { medium: { dateStyle: "medium" }, long: { dateStyle: "long" } } as const;

const MONTH_ABBREVIATIONS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
export type Date_Input = Date | string | number;

/** For `Intl`. */
export function get_locales(): string[] {
  return [get_locale(), FALLBACK_LOCALE];
}

/** Dates and numbers are in the language of the page; only the clock follows the visitor's settings. */
export function does_clock_have_12_hours() {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12 ?? true;
}

export function get_date_format(options: Intl.DateTimeFormatOptions): Date_Format {
  const key = get_locale() + JSON.stringify(options);
  let format = date_formats.get(key);
  if (!format) date_formats.set(key, (format = create_date_format(get_locales(), options)));
  return format;
}

export function get_number_format(options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const key = get_locale() + JSON.stringify(options);
  let format = number_formats.get(key);
  if (!format) number_formats.set(key, (format = new Intl.NumberFormat(get_locales(), options)));
  return format;
}

/**
 * `Intl` writes "1 mai" in French, which has to be "1er mai", and "1 maggio" in Italian, which should be "1º maggio". Some
 * Marathi and Telugu dates have the comma after the day, and some Thai ones have "ค.ศ." for the common era, because most
 * calendars there are Buddhist.
 */
export function fix_date(date: string) {
  if (get_locale().startsWith("th")) return date.replace(/ค\.ศ\.\s*/, "");
  if (get_locale().startsWith("fr")) return date.replace(/(?<!\S)1(?=\s\p{L})/gu, "1er");
  if (get_locale() === "it") return date.replace(/(?<!\S)1(?=\s\p{L})/gu, "1º");
  return /^(mr|te)/.test(get_locale()) ? date.replace(/(\d+), (\S+) (\d{4})$/, "$1 $2, $3") : date;
}

function get_clock_format(options: Intl.DateTimeFormatOptions = {}) {
  return get_date_format({ ...options, timeStyle: "short", hourCycle: does_clock_have_12_hours() ? "h12" : "h23" });
}

/** A whole count with thousands separators: 2997 → "2,997". Numeric strings are accepted; other strings pass through. */
export function format_count(value: number | string): string {
  const number = to_number(value);
  return number === null ? String(value) : get_number_format().format(number);
}

/** At most one decimal: 1012.63 → "1,012.6", 2 → "2". */
export function format_decimal(value: number | string): string {
  const number = to_number(value);
  return number === null ? String(value) : get_number_format({ maximumFractionDigits: 1 }).format(number);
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
  return date ? fix_date(get_date_format(DATE_STYLES[style]).format(date)) : String(value);
}

/** "1:09 AM", on one line; unreadable input is returned as it came. */
export function format_time(value: Date_Input): string {
  const date = to_date(value);
  return date ? tidy_clock(get_clock_format().format(date)) : String(value);
}

/** "Dec 4, 2026, 1:09 AM"; unreadable input is returned as it came. */
export function format_date_time(value: Date_Input): string {
  const date = to_date(value);
  return date ? split_date_time(date).join(" ") : String(value);
}

/**
 * The same in two pieces, so that a line can break between the date and the time: "Dec 4, 2026," and "1:09 AM".
 * Vietnamese puts the time first.
 */
export function split_date_time(date: Date): [string, string] {
  const parts = get_clock_format({ dateStyle: "medium" }).formatToParts(date);
  const is_time_first = TIME_PARTS.has(parts.find(({ type }) => type !== "literal")?.type ?? "");
  const split_at = parts.findIndex(({ type }) => type !== "literal" && TIME_PARTS.has(type) !== is_time_first);
  const join = (pieces: Intl.DateTimeFormatPart[]) =>
    pieces
      .map(({ value }) => value)
      .join("")
      .trim();
  const pieces = [join(parts.slice(0, split_at)), join(parts.slice(split_at))] as const;
  return is_time_first ? [tidy_clock(pieces[0]), pieces[1]] : [fix_date(pieces[0]), tidy_clock(pieces[1])];
}

/** "Sat, Sep 12, 2026". */
export function format_weekday_date(value: Date_Input): string {
  const date = to_date(value);
  return date
    ? fix_date(get_date_format({ weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(date))
    : String(value);
}

/** The days a range spans: "Jun 8 – Dec 3, 2026", or one date when both ends are on the same day. */
export function format_day_range(start: Date_Input, end: Date_Input): string {
  const start_date = to_date(start);
  const end_date = to_date(end);
  if (!start_date || !end_date) return "";
  const is_one_year = start_date.getFullYear() === end_date.getFullYear();
  // `Intl` leaves out the first month in Swahili: "8 – 6 Des 2026".
  if (get_locale().startsWith("sw") && is_one_year && start_date.getMonth() !== end_date.getMonth()) {
    return `${get_date_format({ month: "short", day: "numeric" }).format(start_date)} – ${format_date(end_date)}`;
  }
  return fix_date(get_date_format(DATE_STYLES.medium).formatRange(start_date, end_date));
}

/** "8:30 – 11:49 PM", "11:20 PM – 1:05 AM" or "20:30 – 23:49". */
export function format_time_range(start: Date_Input, end: Date_Input): string {
  const start_date = to_date(start);
  const end_date = to_date(end);
  if (!start_date || !end_date) return "";
  // formatRange adds the dates when the days differ.
  const is_same_day = start_date.toDateString() === end_date.toDateString() && start_date <= end_date;
  return is_same_day && !is_rtl()
    ? tidy_clock(get_clock_format().formatRange(start_date, end_date))
    : follow_page_direction(`${format_time(start_date)} – ${format_time(end_date)}`);
}

/**
 * An hour of the day, 0 to 23: 21 → "9 PM" or "21:00", on one line. In Traditional Chinese, `Intl` says "evening" only with
 * minutes unless it is asked to.
 */
export function format_hour(hour: number): string {
  const options: Intl.DateTimeFormatOptions = does_clock_have_12_hours()
    ? { hour: "numeric", hourCycle: "h12", dayPeriod: get_locale() === "zh-Hant" ? "short" : undefined }
    : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  return tidy_clock(get_date_format({ ...options, timeZone: "UTC" }).format(hour * HOUR));
}

/** Urdu writes "8 PM", which a page that runs from right to left would show as "PM 8". */
function tidy_clock(time: string) {
  const text = time.replace(/(?<!–) (?!–)/g, "\u00a0");
  return is_rtl() ? `\u2068${text}\u2069` : text;
}

/** For two values in a row: without letters ("47% / 53%") or with Latin ones ("9 PM"), they would run from left to right. */
export function follow_page_direction(text: string): string {
  return is_rtl() ? `\u2067${text}\u2069` : text;
}

/** 0.42 → "42%". */
export function format_percent(share: number): string {
  return get_number_format({ style: "percent" }).format(share);
}

/** Names joined with commas: "Likes, Comments, Chats". */
export function format_list(items: string[]): string {
  // `Intl` joins the last two with "및", which is for official letters.
  if (get_locale() === "ko") return items.join(", ");
  return new Intl.ListFormat(get_locales(), { type: "conjunction", style: "narrow" }).format(items);
}

/**
 * A length of time in full minutes: "45 min", "2 h", "3 h 19 min"; from 10 hours on only the hours: "121 h". It stays on
 * one line.
 */
export function format_duration(milliseconds: number): string {
  const minutes = Math.floor(milliseconds / MINUTE);
  if (minutes < 1) return keep_together(t("shared.duration_under_a_minute"));
  if (minutes < 600) return format_minutes(minutes);
  return keep_together(t("shared.duration_hours", { hours: Math.round(milliseconds / HOUR) }));
}

/** "45 min", "2 h", "2 h 15 min". */
export function format_minutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return keep_together(t("shared.duration_minutes", { minutes: rest }));
  if (rest === 0) return keep_together(t("shared.duration_hours", { hours }));
  return keep_together(t("shared.duration_hours_and_minutes", { hours, minutes: rest }));
}

/** Puts no-break spaces between the words of a short text, so it stays on one line. */
export function keep_together(text: string): string {
  return text.replaceAll(" ", "\u00a0");
}

/** Like `format_duration`, to the nearest minute: an estimate of 16.6 minutes is "17 min". */
export function format_estimate(milliseconds: number): string {
  return format_duration(milliseconds < MINUTE ? milliseconds : Math.round(milliseconds / MINUTE) * MINUTE);
}

/** 0 is Sunday: "Sunday" or "Sun". */
export function format_weekday(weekday: number, style: "long" | "short" = "long"): string {
  return get_date_format({ weekday: style, timeZone: "UTC" }).format(Date.UTC(2023, 0, 1 + weekday));
}

/** The weekdays in the order of the calendar, 0 is Sunday. Not every browser knows on which day the week starts. */
export function list_weekdays(): number[] {
  const first_weekday = new Intl.Locale(get_locale()).getWeekInfo?.().firstDay ?? 7;
  return Array.from({ length: 7 }, (_, index) => (first_weekday + index) % 7);
}

/** "December 2026". */
export function format_month(value: Date_Input): string {
  const date = to_date(value);
  return date ? get_date_format({ month: "long", year: "numeric" }).format(date) : String(value);
}

/** "Dec", for the axis of a chart. `Intl` writes "12" in Bulgarian. */
export function format_short_month(date: Date | number, options: Intl.DateTimeFormatOptions = {}): string {
  if (get_locale() === "bg")
    return get_date_format({ ...options, month: "long" })
      .format(date)
      .slice(0, 3);
  return get_date_format({ ...options, month: "short" }).format(date);
}

/** The months a range spans: "Nov 2025 – Nov 2026", or "Nov 2026" when both ends share a month. */
export function format_period(start: Date_Input, end: Date_Input): string {
  const start_date = to_date(start);
  const end_date = to_date(end);
  if (!start_date || !end_date) return "";
  const [first, last] = start_date <= end_date ? [start_date, end_date] : [end_date, start_date];
  return get_date_format({ month: "short", year: "numeric" }).formatRange(first, last);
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
  // In Hebrew, `Intl` adds a number to words that say it: "לפני שעתיים (2)".
  const write = (count: number, unit: Intl.RelativeTimeFormatUnit) =>
    format_relative_time(get_locales(), count, unit).replace(/ \(\d\)$/, "");

  const difference = date.getTime() - now.getTime();
  const distance = Math.abs(difference);
  if (distance < MINUTE) return write(Math.trunc(difference / SECOND), "second");
  if (distance < HOUR) return write(Math.trunc(difference / MINUTE), "minute");
  if (distance < DAY) return write(Math.trunc(difference / HOUR), "hour");

  const days = calendar_days_between(now, date);
  const sign = Math.sign(days);
  const whole_days = Math.abs(days);
  if (whole_days < 7) return write(days, "day");
  if (whole_days < 30) return write(sign * Math.floor(whole_days / 7), "week");
  if (whole_days < 365) return write(sign * Math.floor(whole_days / 30), "month");
  return write(sign * Math.floor(whole_days / 365), "year");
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
