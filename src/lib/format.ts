/**
 * The app's number and date formats. Every count, decimal, date and relative time shown in the dashboard goes through
 * these helpers, so the same value reads the same way everywhere (en-US, tabular-friendly output).
 */

const count_formatter = new Intl.NumberFormat("en-US");
const decimal_formatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const compact_formatter = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const date_formatters = {
  medium: new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }),
  long: new Intl.DateTimeFormat("en-US", { dateStyle: "long" }),
};
const time_formatter = new Intl.DateTimeFormat("en-US", { timeStyle: "short" });
const date_time_formatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const month_formatter = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const period_formatter = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });
const relative_formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const MONTH_ABBREVIATIONS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Earlier dates are placeholders, not activity (see format_period_of). */
const PLACEHOLDER_DATE_CUTOFF = new Date(2000, 0, 1);

export type Date_Input = Date | string | number;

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

/** Short form for big numbers, as on the slides: 999 → "999", 1250 → "1.3K", 50000 → "50K", 1500000 → "1.5M". */
export function format_compact(value: number): string {
  if (Math.abs(value) < 1000) return String(Math.round(value));
  return compact_formatter.format(value);
}

/** A formatted count with the noun that fits it: (1, "post", "posts") → "1 post", (2997, ...) → "2,997 posts". */
export function pluralize(count: number, one: string, many: string): string {
  return `${format_count(count)} ${count === 1 ? one : many}`;
}

/** Parses the export's date strings ("2026-12-04 01:09:45", "06-Sep-1976", ISO), or returns null. */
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
 * placeholders: TikTok writes Unix time 0 (Dec 31, 1969 or Jan 1, 1970) where an entry has no date.
 */
export function format_period_of(values: Iterable<Date_Input>): string {
  let first: Date | null = null;
  let last: Date | null = null;
  for (const value of values) {
    const date = to_date(value);
    if (!date || date < PLACEHOLDER_DATE_CUTOFF) continue;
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
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(trimmed)) return new Date(trimmed.replace(" ", "T"));

  const day_month_year = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(trimmed);
  if (day_month_year) {
    const [, day = "", month = "", year = ""] = day_month_year;
    const month_index = MONTH_ABBREVIATIONS.indexOf(month.toLowerCase());
    return month_index === -1 ? new Date(Number.NaN) : new Date(Number(year), month_index, Number(day));
  }

  return new Date(trimmed);
}

function calendar_days_between(from: Date, to: Date) {
  const from_day = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const to_day = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((to_day - from_day) / DAY);
}
