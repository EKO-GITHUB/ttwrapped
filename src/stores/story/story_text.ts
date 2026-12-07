import { Language } from "@/i18n/languages";
import { get_language, t } from "@/i18n/texts";
import { fix_date, format_hour, get_date_format, keep_together } from "@/lib/format";
import { DAY, DAY_STARTS_AT } from "@/stores/story/calculate_story_stats";
import { Story_Stats } from "@/stores/story/story_types";

const DAY_PARTS = ["mornings", "afternoons", "evenings", "nights"] as const;
const DAY_PART_HOURS = 6;

/** Longer dates, like "21 de septiembre de 2025", could be wider than a narrow column of text. */
const MAX_UNBROKEN_DATE = 18;

/** Between sentences. Thai has none between words only. */
const WITHOUT_SPACES: readonly Language[] = ["zh", "zh-hant", "ja"];

/** Whole sentences one after the other. Empty ones are left out. */
export function join_sentences(sentences: (string | null | undefined | false)[]) {
  return sentences.filter(Boolean).join(WITHOUT_SPACES.includes(get_language()) ? "" : " ");
}

/** "Mornings", "Afternoons", "Evenings" or "Nights". */
export function get_day_part_name(part: number) {
  return t(`story.part_${DAY_PARTS[part]!}`);
}

export function get_day_part_remark(part: number) {
  return t(`story.part_${DAY_PARTS[part]!}_remark`);
}

/** The {start} and {end} of a part of the day: "5 PM" and "11 PM", or "17:00" and "23:00". */
export function get_part_span(part: number) {
  return get_hour_span(DAY_STARTS_AT + part * DAY_PART_HOURS, DAY_PART_HOURS);
}

export function get_hour_span(first_hour: number, hours: number) {
  const [start, end] = [first_hour, first_hour + hours].map((hour) => format_hour(hour % 24));
  return { start: start!, end: end! };
}

/** 0 is Monday. */
export function format_weekday(weekday: number) {
  return format_day(weekday + 4, { weekday: "long" });
}

/** A story day as text; the day is already local, so it is written as if it were UTC. */
export function format_day(day: number, options: Intl.DateTimeFormatOptions) {
  return keep_date_together(get_date_format({ timeZone: "UTC", ...options }).format(day * DAY));
}

/** "September". `Intl` writes a Greek month in the genitive, as in a date, unless there is a year with it. */
export function format_month_name(day: number) {
  if (get_language() !== "el") return format_day(day, { month: "long" });
  const parts = get_date_format({ timeZone: "UTC", month: "long", year: "numeric" }).formatToParts(day * DAY);
  return parts.find(({ type }) => type === "month")?.value ?? "";
}

export function format_moment(time: number, options: Intl.DateTimeFormatOptions) {
  return keep_date_together(get_date_format(options).format(time));
}

/** "June 7", with the year when it isn't in the last year of the period. */
export function format_story_date(day: number, period: Story_Stats["period"]) {
  return format_day(day, { month: "long", day: "numeric", ...with_year(day, period) });
}

/** "Jun 7 to Dec 3, 2026", "Dec 4, 2025 to Dec 3, 2026" or "Dec 3, 2026". */
export function format_story_period({ period }: Story_Stats) {
  const write = (day: number, has_year: boolean) =>
    format_day(day, { month: "short", day: "numeric", ...(has_year && { year: "numeric" }) });
  if (period.start_day === period.end_day) return write(period.end_day, true);
  // Chinese and Japanese begin with the year, so it belongs to the first date when both have the same.
  const [first] = get_date_format({ year: "numeric", month: "short", day: "numeric" }).formatToParts(0);
  const is_one_year = get_year(period.start_day) === get_year(period.end_day);
  const is_year_first = first?.type === "year";
  const start = write(period.start_day, !is_one_year || is_year_first);
  const end = write(period.end_day, !is_one_year || !is_year_first);
  return t("story.period", { start, end });
}

export function format_start({ period }: Story_Stats) {
  return format_story_date(period.start_day, period);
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

function keep_date_together(text: string) {
  const date = fix_date(text);
  return date.length <= MAX_UNBROKEN_DATE ? keep_together(date) : date;
}

function get_year(day: number) {
  return new Date(day * DAY).getUTCFullYear();
}
