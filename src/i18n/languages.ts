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
const OTHER_CODES: Partial<Record<string, Language>> = { tl: "fil", nb: "no", nn: "no", iw: "he", in: "id" };
const TRADITIONAL_CHINESE = /^zh-(?:hant|tw|hk|mo)\b/;

/** The first of the visitor's languages that the site has, in their order. */
export function find_language(wanted: readonly string[]): Language | null {
  for (const tag of wanted.map((one) => one.toLowerCase())) {
    if (TRADITIONAL_CHINESE.test(tag)) return "zh-hant";
    const code = tag.split("-")[0] ?? "";
    if (is_language(code)) return code;
    if (Object.hasOwn(OTHER_CODES, code)) return OTHER_CODES[code] ?? null;
  }
  return null;
}
