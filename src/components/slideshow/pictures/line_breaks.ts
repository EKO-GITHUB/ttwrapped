import { Language } from "@/i18n/languages";
import { get_language, get_locale } from "@/i18n/texts";

const WITHOUT_SPACES: readonly Language[] = ["zh", "zh-hant", "ja", "th"];

const NEVER_FIRST = /^[\s\p{M}\p{Pe}\p{Pf}\p{Pd}\p{Lm}、。，．・：；！？,.:;!?%％…‥〜～]/u;
/** Digits stay with what they count, also after a space. */
const NEVER_LAST = /(?:[\u00a0\p{Ps}\p{Pi}]|\d ?)$/u;
/** Dates and times stay together too ("12月7日", "午後5時", "12:28"), and so do "計36日" and "約40分". */
const NEVER_BEFORE_DIGITS = /(?:\d[年月:]|[計約]|午前|午後|上午|下午|凌晨|清晨|早上|中午|晚上)$/;
/** Japanese endings and particles belong to the word before them. A longer phrase might not fit a line. */
const JAPANESE_ENDING = /^\p{Script=Hiragana}/u;
const MAX_PHRASE = 7;

/**
 * A text in pieces that each stay on one line. Spaces are at the end of the piece before them. Chinese, Japanese and Thai
 * have no spaces between words, so the browser's dictionary finds the words.
 */
export function split_at_line_breaks(text: string): string[] {
  if (has_spaces()) return text.split(/(?<= )/);

  const pieces: string[] = [];
  for (const word of split_words(text)) {
    const last = pieces.at(-1);
    if (last !== undefined && belongs_together(last, word)) pieces[pieces.length - 1] = last + word;
    else pieces.push(word);
  }
  return pieces;
}

export function has_spaces() {
  return !WITHOUT_SPACES.includes(get_language());
}

function belongs_together(last: string, word: string) {
  if (NEVER_FIRST.test(word) || NEVER_LAST.test(last)) return true;
  if (/^\d/.test(word)) return NEVER_BEFORE_DIGITS.test(last);
  return JAPANESE_ENDING.test(word) && /[\p{L}\p{N}]$/u.test(last) && (last + word).length <= MAX_PHRASE;
}

function split_words(text: string) {
  if (typeof Intl.Segmenter !== "function") return text.match(/[!-~]+|./gsu) ?? [];
  const words = new Intl.Segmenter(get_locale(), { granularity: "word" }).segment(text);
  return Array.from(words, ({ segment }) => segment);
}
