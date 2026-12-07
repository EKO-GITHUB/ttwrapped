/**
 * The languages of the site, in the order people look for theirs: by alphabet, then by script. The key is the address ("/de";
 * English has none) and what search engines are told. All of them write digits as 0 to 9, which the headline font has.
 */
export const LANGUAGES = {
  en: { name: "English", locale: "en-US", direction: "ltr" },
  id: { name: "Bahasa Indonesia", locale: "id", direction: "ltr" },
  ms: { name: "Bahasa Melayu", locale: "ms", direction: "ltr" },
  cs: { name: "Čeština", locale: "cs", direction: "ltr" },
  da: { name: "Dansk", locale: "da", direction: "ltr" },
  de: { name: "Deutsch", locale: "de", direction: "ltr" },
  es: { name: "Español", locale: "es-419", direction: "ltr" },
  fil: { name: "Filipino", locale: "fil", direction: "ltr" },
  fr: { name: "Français", locale: "fr", direction: "ltr" },
  ha: { name: "Hausa", locale: "ha", direction: "ltr" },
  hr: { name: "Hrvatski", locale: "hr", direction: "ltr" },
  it: { name: "Italiano", locale: "it", direction: "ltr" },
  sw: { name: "Kiswahili", locale: "sw", direction: "ltr" },
  hu: { name: "Magyar", locale: "hu", direction: "ltr" },
  nl: { name: "Nederlands", locale: "nl", direction: "ltr" },
  no: { name: "Norsk", locale: "nb", direction: "ltr" },
  pl: { name: "Polski", locale: "pl", direction: "ltr" },
  pt: { name: "Português", locale: "pt-BR", direction: "ltr" },
  ro: { name: "Română", locale: "ro", direction: "ltr" },
  sk: { name: "Slovenčina", locale: "sk", direction: "ltr" },
  fi: { name: "Suomi", locale: "fi", direction: "ltr" },
  sv: { name: "Svenska", locale: "sv", direction: "ltr" },
  vi: { name: "Tiếng Việt", locale: "vi", direction: "ltr" },
  tr: { name: "Türkçe", locale: "tr", direction: "ltr" },
  el: { name: "Ελληνικά", locale: "el", direction: "ltr" },
  bg: { name: "Български", locale: "bg", direction: "ltr" },
  ru: { name: "Русский", locale: "ru", direction: "ltr" },
  uk: { name: "Українська", locale: "uk", direction: "ltr" },
  he: { name: "עברית", locale: "he", direction: "rtl" },
  ar: { name: "العربية", locale: "ar-u-nu-latn", direction: "rtl" },
  ur: { name: "اردو", locale: "ur-u-nu-latn", direction: "rtl" },
  hi: { name: "हिन्दी", locale: "hi-u-nu-latn", direction: "ltr" },
  mr: { name: "मराठी", locale: "mr-u-nu-latn", direction: "ltr" },
  bn: { name: "বাংলা", locale: "bn-u-nu-latn", direction: "ltr" },
  te: { name: "తెలుగు", locale: "te-u-nu-latn", direction: "ltr" },
  th: { name: "ไทย", locale: "th-u-ca-gregory-nu-latn", direction: "ltr" },
  ko: { name: "한국어", locale: "ko", direction: "ltr" },
  ja: { name: "日本語", locale: "ja", direction: "ltr" },
  zh: { name: "简体中文", locale: "zh-Hans", direction: "ltr" },
  "zh-hant": { name: "繁體中文", locale: "zh-Hant", direction: "ltr" },
} as const satisfies Record<string, { name: string; locale: string; direction: "ltr" | "rtl" }>;

/**
 * The second choice for `Intl`. Chrome doesn't know Hausa, and without one it writes dates and numbers and chooses plurals in
 * the language of the browser.
 */
export const FALLBACK_LOCALE = "en-GB";

export type Language = keyof typeof LANGUAGES;

/**
 * For `Intl`, where the visitor's country writes dates (English) or numbers (Spanish) in another way than most people with
 * their language. Only three more, because dates of some countries, like "12-09-2026" in Chile, don't fit into our sentences.
 */
export function find_locale(language: Language, browser_languages: readonly string[]): string {
  const tags = browser_languages.map((tag) => tag.slice(0, 5).toLowerCase());
  const tag = tags.find((one) => one.startsWith(`${language}-`) && /[a-z]{2}$/.test(one));
  if (tag && language === "es") {
    if (tag === "es-es") return "es-ES";
    if (new Intl.NumberFormat(tag).format(12_345) === "12.345") return "es-AR";
  }
  if (tag && language === "en") {
    const date = new Intl.DateTimeFormat(tag, { dateStyle: "long", timeZone: "UTC" }).format(Date.UTC(2026, 4, 1));
    if (date.startsWith("1 ")) return "en-GB";
  }
  return LANGUAGES[language].locale;
}

export const LANGUAGE_CODES = Object.keys(LANGUAGES) as Language[];

export function is_language(code: string): code is Language {
  return Object.hasOwn(LANGUAGES, code);
}

/** "/terms" in German is "/de/terms". The address can have a query or a hash. */
export function localize_path(language: Language, path: string) {
  if (language === "en") return path;
  return path.startsWith("/") && path.length > 1 && !path.startsWith("/#")
    ? `/${language}${path}`
    : `/${language}${path.slice(1)}`;
}

/** Other codes browsers use for languages of the site. */
const OTHER_CODES = new Map<string, Language>([
  ["tl", "fil"],
  ["nb", "no"],
  ["nn", "no"],
  ["iw", "he"],
  ["in", "id"],
  ["yue", "zh-hant"],
]);
const TRADITIONAL_CHINESE = /^zh-(?:hant|tw|hk|mo)\b/;

/** Languages the site doesn't have, by the one most people who speak them can read. From Unicode's list of such pairs. */
const CLOSE_LANGUAGES = {
  da: ["fo"],
  de: ["gsw", "lb", "rm"],
  es: ["ca", "eu", "gl"],
  fr: ["br", "co", "ht", "oc"],
  hr: ["bs", "sh"],
  id: ["jv", "su"],
  nl: ["fy"],
  ru: ["be", "kk", "ky", "tt"],
} satisfies Partial<Record<Language, string[]>>;

/**
 * The first of the visitor's languages that the site has, in their order, or else one close to them. Browsers often add
 * English on their own, so a close language goes before English further down: Indonesian for "jv, en".
 */
export function find_language(wanted: readonly string[]): Language | null {
  let close: Language | null = null;
  for (const tag of wanted) {
    const language = match_tag(tag.toLowerCase());
    if (language) return language === "en" ? (close ?? language) : language;
    close ??= find_close_language(tag.toLowerCase());
  }
  return close;
}

function match_tag(tag: string): Language | null {
  if (TRADITIONAL_CHINESE.test(tag)) return "zh-hant";
  const code = get_code(tag);
  return is_language(code) ? code : (OTHER_CODES.get(code) ?? null);
}

function find_close_language(tag: string): Language | null {
  const entries = Object.entries(CLOSE_LANGUAGES) as [Language, string[]][];
  return entries.find(([, codes]) => codes.includes(get_code(tag)))?.[0] ?? null;
}

function get_code(tag: string) {
  return tag.split("-")[0] ?? "";
}
