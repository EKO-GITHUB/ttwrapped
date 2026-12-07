import { ReactNode } from "react";
import { Rich_Values, Translator, create_translator } from "./create_translator";
import { Message_Values } from "./format_message";
import { LANGUAGES, Language, find_locale } from "./languages";
import { Message_File, Messages, RESULT_FILES, Text_Key } from "./messages";

/**
 * The texts of the page that is open, for everything that only runs in the browser: the store, the story, the canvas and
 * the dashboard. A page has one language until it is left, so nothing has to listen for changes. What the server also
 * renders uses `useTexts` (client components) or `get_texts` (server components) instead, because a server writes pages in
 * many languages at once.
 */
let language: Language = "en";
let browser_languages: readonly string[] = [];
let locale: string = LANGUAGES[language].locale;
let messages: Partial<Messages> = {};
let translator: Translator<Message_File> = create_translator(language, messages);

export function set_texts(
  new_language: Language,
  new_messages: Partial<Messages>,
  new_browser_languages = browser_languages,
) {
  messages = new_language === language ? { ...messages, ...new_messages } : new_messages;
  language = new_language;
  browser_languages = new_browser_languages;
  locale = find_locale(language, browser_languages);
  translator = create_translator(language, messages, locale);
}

export function t(key: Text_Key, values?: Message_Values): string {
  return translator.t(key, values);
}

export function t_rich(key: Text_Key, values: Rich_Values): ReactNode {
  return translator.t_rich(key, values);
}

export function get_language() {
  return language;
}

/** For `Intl`. */
export function get_locale() {
  return locale;
}

/** Every character of these files once, to load the parts of a font that have them. */
export function get_letters(files: Message_File[]): string {
  const texts = files.flatMap((file): string[] => Object.values(messages[file] ?? {}));
  return [...new Set(texts.join("").replace(/<\/?[a-z_]+>|[{}]/g, ""))].join("");
}

export function is_rtl() {
  return LANGUAGES[language].direction === "rtl";
}

let loading: Promise<void> | null = null;

/** Everything a view with results says. A failed download is tried again the next time. */
export function load_result_texts(): Promise<void> {
  loading ??= import_result_texts().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

async function import_result_texts() {
  const files = await Promise.all(
    RESULT_FILES.map(async (file) => [file, await import_texts(language, file)] as const),
  );
  set_texts(language, Object.fromEntries(files) as Partial<Messages>);
}

/** The language has to be an argument: Turbopack takes the variable above for a constant and bundles only English. */
async function import_texts(from: Language, file: Message_File): Promise<unknown> {
  return ((await import(`@/messages/${from}/${file}.json`)) as { default: unknown }).default;
}
