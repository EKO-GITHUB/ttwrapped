import {
  Anek_Bangla,
  Anek_Devanagari,
  Anek_Telugu,
  Noto_Sans_Arabic,
  Noto_Sans_Hebrew,
  Noto_Sans_Thai,
  TikTok_Sans,
} from "next/font/google";
import local_font from "next/font/local";
import { Language } from "@/i18n/languages";

/** Latin, Vietnamese, Greek and Cyrillic letters. The other fonts add what it doesn't have, with the same weights and widths. */
export const tiktok_sans = TikTok_Sans({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-tiktok-sans",
  preload: false,
  adjustFontFallback: false,
  fallback: ["TikTok Sans Fallback"],
});

const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], axes: ["wdth"], variable: "--font-script", preload: false });
const devanagari = Anek_Devanagari({
  subsets: ["devanagari"],
  axes: ["wdth"],
  variable: "--font-script",
  preload: false,
});
const bangla = Anek_Bangla({ subsets: ["bengali"], axes: ["wdth"], variable: "--font-script", preload: false });
const telugu = Anek_Telugu({ subsets: ["telugu"], axes: ["wdth"], variable: "--font-script", preload: false });
const hebrew = Noto_Sans_Hebrew({ subsets: ["hebrew"], axes: ["wdth"], variable: "--font-script", preload: false });
const thai = Noto_Sans_Thai({ subsets: ["thai"], axes: ["wdth"], variable: "--font-script", preload: false });

/** Only with the letters of our own texts (scripts/subset_fonts.py). Names and other words people wrote use a font of the system. */
const chinese = local_font({
  src: "../fonts/NotoSansSC.woff2",
  weight: "100 900",
  variable: "--font-script",
  preload: false,
  adjustFontFallback: false,
});
const traditional_chinese = local_font({
  src: "../fonts/NotoSansTC.woff2",
  weight: "100 900",
  variable: "--font-script",
  preload: false,
  adjustFontFallback: false,
});
const korean = local_font({
  src: "../fonts/NotoSansKR.woff2",
  weight: "100 900",
  variable: "--font-script",
  preload: false,
  adjustFontFallback: false,
});
const japanese = local_font({
  src: "../fonts/NotoSansJP.woff2",
  weight: "100 900",
  variable: "--font-script",
  preload: false,
  adjustFontFallback: false,
});

const SCRIPT_FONTS: Partial<Record<Language, typeof arabic>> = {
  zh: chinese,
  "zh-hant": traditional_chinese,
  ko: korean,
  ja: japanese,
  ar: arabic,
  ur: arabic,
  hi: devanagari,
  mr: devanagari,
  bn: bangla,
  te: telugu,
  he: hebrew,
  th: thai,
};

/** Fonts of Apple, Windows and Android for what the others don't have. The same are in `--font-system` in globals.css. */
const SYSTEM_FONTS: Partial<Record<Language, string>> = {
  zh: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC"',
  "zh-hant": '"PingFang TC", "Microsoft JhengHei", "Noto Sans TC", "Noto Sans CJK TC"',
  ko: '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR"',
  ja: '"Hiragino Sans", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP"',
};

export function get_font_class(language: Language) {
  return [tiktok_sans.variable, SCRIPT_FONTS[language]?.variable].filter(Boolean).join(" ");
}

/** For the canvas, which doesn't know CSS variables. */
export function get_font_family(language: Language) {
  return [tiktok_sans.style.fontFamily, SCRIPT_FONTS[language]?.style.fontFamily, SYSTEM_FONTS[language], "sans-serif"]
    .filter(Boolean)
    .join(", ");
}
