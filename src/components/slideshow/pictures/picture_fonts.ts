import { Language } from "@/i18n/languages";
import { get_language, get_letters } from "@/i18n/texts";
import { get_font_family, tiktok_sans } from "@/lib/fonts";
import { get_date_format, get_number_format } from "@/lib/format";

const STYLES = ["900 condensed 100px", "500 40px", "600 40px", "800 40px"];

type Line_Heights = { headline: number; text: number };

const LATIN_LINES: Line_Heights = { headline: 1.06, text: 1.28 };
const DEVANAGARI_LINES: Line_Heights = { headline: 1.34, text: 1.42 };
const ARABIC_LINES: Line_Heights = { headline: 1.36, text: 1.46 };
const EAST_ASIAN_LINES: Line_Heights = { headline: 1.1, text: 1.4 };

/** For scripts with marks above and below their letters. */
const LINE_HEIGHTS: Partial<Record<Language, Line_Heights>> = {
  vi: { headline: 1.36, text: 1.34 },
  hi: DEVANAGARI_LINES,
  mr: DEVANAGARI_LINES,
  bn: DEVANAGARI_LINES,
  te: { headline: 1.42, text: 1.48 },
  ar: ARABIC_LINES,
  ur: ARABIC_LINES,
  th: { headline: 1.4, text: 1.5 },
  ko: EAST_ASIAN_LINES,
  ja: EAST_ASIAN_LINES,
  zh: EAST_ASIAN_LINES,
  "zh-hant": EAST_ASIAN_LINES,
};

/** The vowel signs above Arabic letters, as in "26 تعليقًا", are higher than any letter. */
const HIGH_SIGNS = /[ًٌَُّْ]/;

/** Room to add above a headline, as a part of its size. */
export function get_headline_rise(text: string) {
  return HIGH_SIGNS.test(text) ? 0.22 : 0;
}

/** As parts of the text size, the same on slides and on their pictures. */
export function get_line_heights(): Line_Heights {
  return LINE_HEIGHTS[get_language()] ?? LATIN_LINES;
}

/** How much higher the lines of this language are than those of English, for layouts with fixed heights. */
export function get_line_stretch() {
  return get_line_heights().text / LATIN_LINES.text;
}

export function get_text_font(size: number, weight: number) {
  return `${weight} ${size}px ${get_font_family(get_language())}`;
}

export function get_headline_font(size: number) {
  return `900 condensed ${size}px ${get_font_family(get_language())}`;
}

/**
 * A canvas doesn't wait for fonts or draw again when they arrive. A font has a file for each script, and the browser loads
 * those with letters of the given text, from every font it is given: without its own letters only, the second font would
 * also load a Latin file that nothing uses.
 */
export async function load_story_fonts() {
  const letters = get_letters(["story", "player", "cards"]) + get_format_letters();
  const other_letters = letters.replace(/[\u0000-\u058f\u1e00-\u2bff]/g, "");
  await Promise.all(
    STYLES.flatMap((style) => [
      document.fonts.load(`${style} ${tiktok_sans.style.fontFamily}`, letters),
      document.fonts.load(`${style} ${get_font_family(get_language())}`, other_letters),
    ]),
  );
}

/** Names of months and weekdays, and the signs in dates, times and numbers aren't in the messages. */
function get_format_letters() {
  const number = 12345678.9;
  const texts = [get_number_format().format(number), get_number_format({ style: "percent" }).format(number)];
  for (const length of ["long", "short"] as const) {
    const format = get_date_format({
      weekday: length,
      year: "numeric",
      month: length,
      day: "numeric",
      hour: "numeric",
    });
    for (let month = 0; month < 12; month += 1) texts.push(format.format(new Date(2026, month, 1, month * 2)));
    texts.push(format.formatRange(new Date(2025, 0, 1), new Date(2026, 0, 1)));
  }
  return [...new Set(texts.join("0"))].join("");
}
