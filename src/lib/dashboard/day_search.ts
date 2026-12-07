import { LANGUAGES } from "@/i18n/languages";
import { get_language } from "@/i18n/texts";
import { format_date, get_locales } from "@/lib/format";
import { create_date_format } from "@/lib/hausa_dates";
import { day_to_date, day_to_iso } from "./calendar_day";

/** What one piece of a typed date says. "mar" is March or Tuesday in Spanish, so a name can have months and weekdays. */
type Date_Piece = { year?: number; day?: number; months?: number[]; weekdays?: number[] };

type Date_Names = {
  /** The names of each month and each weekday, long and short. */
  months: string[][];
  weekdays: string[][];
  /** Words that only connect the others: "12 de septiembre de 2026". */
  fillers: Set<string>;
};

const NAME_FORMATS: Intl.DateTimeFormatOptions[] = [
  { month: "long", timeZone: "UTC" },
  { month: "short", timeZone: "UTC" },
  { month: "long", year: "numeric", timeZone: "UTC" },
  { weekday: "long", timeZone: "UTC" },
  { weekday: "short", timeZone: "UTC" },
  { dateStyle: "full", timeZone: "UTC" },
  { dateStyle: "medium", timeZone: "UTC" },
  { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" },
];

/** Fillers that `Intl` doesn't write: "the 12th of September", "ngày 12 tháng 9 năm 2026", "12 сентября 2026 года". */
const OTHER_FILLERS = ["the", "of", "ngày", "năm", "года"];

const YEAR_AND_MONTH = /(\d{4})([-/.]) ?(\d{1,2})(?:\2 ?(\d{1,2}))?(?!\d)/y;
const MONTH_AND_YEAR = /(\d{1,2})[-/.](\d{4})(?!\d)/y;
const DAY_AND_MONTH = /(\d{1,2})([-/.]) ?(\d{1,2})(?:\2 ?(\d{4}|\d{2}))?(?!\d)/y;
/** Also in Korean, whose syllables are in pieces by then (`tidy`). */
const EAST_ASIAN_NUMBER = new RegExp(
  "(?:(\\d{4}) ?(?:年|년)|(\\d{1,2}) ?(?:月份?|월)|(\\d{1,2}) ?(?:[日号號]|일))".normalize("NFKD"),
  "y",
);
const NUMBER = /(?:(\d{4})|(\d{1,2})(?:st|nd|rd|th|er|o)?)(?![\p{L}\p{M}\d])/uy;
const WORD = /[\p{L}\p{M}]+/uy;
const SEPARATORS = /[\s,.،、॰()-]+/y;

/**
 * Accents of Latin, Greek and Cyrillic letters, hamza and madda, marks for the direction or the joining of letters,
 * apostrophes, also the Hebrew one.
 */
const IGNORED = /[\u0300-\u036F\u0653-\u0655\u200B-\u200F\u061C\u2066-\u2069\u05F3'’ʼ]/g;

/** Arabic, Urdu, Hindi and Marathi, Bengali, Telugu, Thai: the page writes 0 to 9, but keyboards have these too. */
const OTHER_DIGITS = "٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹०१२३४५६७८९০১২৩৪৫৬৭৮৯౦౧౨౩౪౫౬౭౮౯๐๑๒๓๔๕๖๗๘๙";
const OTHER_DIGIT = new RegExp(`[${OTHER_DIGITS}]`, "g");

/** "12 בספטמבר" is "12 in September", in one word. */
const HEBREW_IN = /^ב(?=\p{L})/u;

const names_by_locales = new Map<string, Date_Names>();

/**
 * Finds dates the way people type them, in the language of the page or in English: "sep 12", "12 September 2026",
 * "saturday", "9/12", "12.09.2026", "9月12日" or "2026-09-12". Every piece must match the date: a number exactly, so
 * "sep 1" isn't also September 12, and a name in full or from its start. Returns null when the query can't be a date (a video link),
 * so callers can skip the dates. Takes the number of a day, not a moment, because days of watching run until 5 AM. The
 * answer is kept per day, since a long history has few different days.
 */
export function create_day_matcher(query: string): ((day: number) => boolean) | null {
  const pieces = read_date(tidy(query));
  if (!pieces) return null;

  const answers = new Map<number, boolean>();
  return (day) => {
    const known = answers.get(day);
    if (known !== undefined) return known;
    const date = day_to_date(day);
    const is_match = pieces.every((piece) => matches_date(piece, date));
    answers.set(day, is_match);
    return is_match;
  };
}

/** A day to put into a search box: as the page writes it, or "2026-09-12" should a browser write it in an unknown way. */
export function format_day_query(day: number): string {
  const text = format_date(day_to_date(day));
  return create_day_matcher(text)?.(day) ? text : day_to_iso(day);
}

function matches_date({ year, day, months, weekdays }: Date_Piece, date: Date) {
  if (year !== undefined && year !== date.getFullYear()) return false;
  if (day !== undefined && day !== date.getDate()) return false;
  if (!months && !weekdays) return true;
  return Boolean(months?.includes(date.getMonth()) || weekdays?.includes(date.getDay()));
}

function read_date(text: string): Date_Piece[] | null {
  const names = get_names(get_locales());
  // One letter is the start of a name in every language, and a whole weekday in Japanese. In Bengali it can be May.
  if (/^\p{L}\p{M}*$/u.test(text) && !names.months.flat().includes(text)) return null;

  const english_names = get_names([LANGUAGES.en.locale]);
  const pieces: Date_Piece[] = [];
  let position = 0;

  const read = (pattern: RegExp) => {
    pattern.lastIndex = position;
    const match = pattern.exec(text);
    if (match) position = pattern.lastIndex;
    return match;
  };

  read(SEPARATORS);
  while (position < text.length) {
    const phrase = find_phrase(text.slice(position), names);
    position += phrase.length;
    const word = phrase || read(WORD)?.[0];
    if (!word) {
      const numbers = read_numbers(read);
      if (!numbers) return null;
      pieces.push(numbers);
    } else if (!names.fillers.has(word)) {
      const named =
        find_by_name(word, names) ??
        find_by_name(word.replace(HEBREW_IN, ""), names) ??
        find_by_name(word, english_names);
      if (!named) return null;
      pieces.push(named);
    }
    read(SEPARATORS);
  }
  return pieces.length > 0 ? choose_months_or_weekdays(pieces) : null;
}

function read_numbers(read: (pattern: RegExp) => RegExpExecArray | null): Date_Piece | null {
  let match = read(YEAR_AND_MONTH);
  if (match) return to_piece(match[1], match[3], match[4]);

  match = read(MONTH_AND_YEAR);
  if (match) return to_piece(match[2], match[1]);

  match = read(DAY_AND_MONTH);
  if (match) {
    const [, first, , second, year] = match;
    const is_day_first = Number(first) > 12 || (Number(second) <= 12 && is_day_before_month());
    const full_year = year?.length === 2 ? `20${year}` : year;
    return is_day_first ? to_piece(full_year, second, first) : to_piece(full_year, first, second);
  }

  match = read(EAST_ASIAN_NUMBER);
  if (match) return to_piece(match[1], match[2], match[3]);

  match = read(NUMBER);
  return match && to_piece(match[1], undefined, match[2]);
}

function to_piece(year?: string, month?: string, day?: string): Date_Piece {
  return {
    year: year === undefined ? undefined : Number(year),
    months: month === undefined ? undefined : [Number(month) - 1],
    day: day === undefined ? undefined : Number(day),
  };
}

/** On the English page, "9/12" is September 12 or December 9 by how the visitor's browser writes dates. */
function is_day_before_month() {
  // Dates with a year begin with it in Swedish, but 12/9 is September 12.
  if (get_language() === "sv") return true;
  const locales = get_language() === "en" ? undefined : get_locales();
  const parts = new Intl.DateTimeFormat(locales, { dateStyle: "short" }).formatToParts();
  return parts.find(({ type }) => type === "day" || type === "month")?.type === "day";
}

/** A name of several words at the start of the text: "thứ bảy", "tháng 9", "segunda-feira" or "ก.ย.". */
function find_phrase(text: string, { months, weekdays }: Date_Names) {
  const phrases = [...months, ...weekdays].flat().filter((name) => /[ .]/.test(name));
  return phrases.find((name) => text.startsWith(name) && !/^[\p{L}\p{M}\d]/u.test(text.slice(name.length))) ?? "";
}

/**
 * "thang" is the start of every month in Vietnamese, so a name with a number has to be there in full. A name in full isn't
 * the start of another one: "pazar" is Sunday in Turkish and "pazartesi" Monday.
 */
function find_by_name(word: string, names: Date_Names): Date_Piece | null {
  const list = (groups: string[][]) => {
    const is_in_full = groups.some((group) => group.includes(word));
    const is_match = (name: string) => (is_in_full || /\d/.test(name) ? name === word : name.startsWith(word));
    return groups.flatMap((group, index) => (group.some(is_match) ? [index] : []));
  };
  const months = list(names.months);
  const weekdays = list(names.weekdays);
  if (months.length === 0 && weekdays.length === 0) return null;
  return { months: months.length > 0 ? months : undefined, weekdays: weekdays.length > 0 ? weekdays : undefined };
}

/** "mar 12" is March 12 in Spanish, not every 12th that is a Tuesday, but "mar 12 mayo" can only mean a Tuesday. */
function choose_months_or_weekdays(pieces: Date_Piece[]) {
  const has_month = pieces.some((piece) => piece.months && !piece.weekdays);
  const has_number = pieces.some((piece) => piece.day !== undefined || piece.year !== undefined);
  return pieces.map((piece) => {
    if (!piece.months || !piece.weekdays) return piece;
    if (has_month) return { weekdays: piece.weekdays };
    return has_number ? { months: piece.months } : piece;
  });
}

function get_names(locales: string[]): Date_Names {
  const known = names_by_locales.get(locales.join());
  if (known) return known;

  const formats = NAME_FORMATS.map((options) => create_date_format(locales, options));
  const list_names = (type: "month" | "weekday", time: number) => {
    const parts = formats.flatMap((format) => format.formatToParts(time)).filter((part) => part.type === type);
    const names = parts.map(({ value }) => tidy(value).replace(/[.॰]$/, "")).filter((name) => /\p{L}/u.test(name));
    return [...new Set(names)];
  };
  const connecting = formats
    .flatMap((format) => format.formatToParts(0))
    .filter(({ type, value }) => type === "literal" && !/[年月日년월일]/.test(value))
    .flatMap(({ value }) => tidy(value).match(/[\p{L}\p{M}]+/gu) ?? []);

  const names = {
    months: Array.from({ length: 12 }, (_, month) => list_names("month", Date.UTC(2023, month, 1))),
    weekdays: Array.from({ length: 7 }, (_, weekday) => list_names("weekday", Date.UTC(2023, 0, 1 + weekday))),
    fillers: new Set([...connecting, ...OTHER_FILLERS.map(tidy)]),
  };
  names_by_locales.set(locales.join(), names);
  return names;
}

/** One spelling for what people type differently: case, accents, digits, zeros in front, hyphens and spaces. */
function tidy(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(IGNORED, "")
    .replace(/ı/g, "i")
    .replace(OTHER_DIGIT, (digit) => String(OTHER_DIGITS.indexOf(digit) % 10))
    .replace(/(^|\D)0(?=\d(?!\d))/g, "$1")
    .replace(/(\p{L}\p{M}*)-(?=\p{L})/gu, "$1 ")
    .replace(/\s+/g, " ")
    .trim();
}
