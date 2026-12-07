import { day_to_date } from "./calendar_day";

const DATE_WORD = /^(?:\d{1,4}|\d{4}-\d{1,2}(?:-\d{1,2})?|\d{1,2}\/\d{1,2}(?:\/(?:\d{2}|\d{4}))?|[a-z]+)$/;

const long_day_formatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

/**
 * Finds dates the way people type them: "sep 12", "12 September 2026", "saturday", "9/12" or "2026-09-12". Every word must
 * match the date: a number exactly, so "sep 1" isn't also September 12, and a name from its start. Returns null when the
 * query can't be a date (a video link), so callers can skip the dates. Takes the number of a day, not a moment, because days of
 * watching run until 5 AM. The answer is kept per day, since a long history has few different days.
 */
export function create_day_matcher(query: string): ((day: number) => boolean) | null {
  const words = query
    .toLowerCase()
    .split(/[\s,]+/)
    .map((word) => word.replace(/\.$/, ""))
    .filter(Boolean);
  const can_be_date = words.length > 0 && words.every((word) => DATE_WORD.test(word));
  if (!can_be_date) return null;

  const answers = new Map<number, boolean>();
  return (day) => {
    const known = answers.get(day);
    if (known !== undefined) return known;
    const is_match = matches_day(words, day);
    answers.set(day, is_match);
    return is_match;
  };
}

function matches_day(words: string[], day: number) {
  const date = day_to_date(day);
  const names = long_day_formatter
    .format(date)
    .toLowerCase()
    .split(/[\s,]+/)
    .filter((part) => /^[a-z]/.test(part));
  return words.every((word) => {
    if (word.includes("-")) return matches_numeric_date(word, date);
    if (word.includes("/")) return matches_slash_date(word, date);
    if (/^\d/.test(word)) return Number(word) === date.getDate() || Number(word) === date.getFullYear();
    return names.some((name) => name.startsWith(word));
  });
}

function matches_numeric_date(word: string, date: Date) {
  const [year, month, day] = word.split("-").map(Number);
  return year === date.getFullYear() && month === date.getMonth() + 1 && (day === undefined || day === date.getDate());
}

/** "9/12" is September 12 or December 9, by how the visitor's browser writes dates. */
function matches_slash_date(word: string, date: Date) {
  const [first = 0, second = 0, year] = word.split("/").map(Number);
  const is_day_first = first > 12 || (second <= 12 && does_browser_put_day_first());
  const [month, day] = is_day_first ? [second, first] : [first, second];
  const is_year = year === undefined || year === date.getFullYear() || year + 2000 === date.getFullYear();
  return is_year && month === date.getMonth() + 1 && day === date.getDate();
}

function does_browser_put_day_first() {
  const parts = new Intl.DateTimeFormat(undefined, { month: "numeric", day: "numeric" }).formatToParts();
  return parts.find(({ type }) => type === "day" || type === "month")?.type === "day";
}
