import { readFileSync } from "node:fs";
import { Language } from "@/i18n/languages";
import { Messages } from "@/i18n/messages";
import { set_texts } from "@/i18n/texts";

const MESSAGE_FILES = [
  "page",
  "long",
  "shared",
  "story",
  "player",
  "cards",
  "reports",
  "watching",
  "activity",
  "account",
] as const;

/** The app's texts in a language, as on its page with results. The tests start in English. */
export function use_language(language: Language, browser_languages: string[] = []) {
  set_texts(language, read_messages(language), browser_languages);
}

export function read_messages(language: Language): Messages {
  const files = MESSAGE_FILES.map((file) => [
    file,
    JSON.parse(readFileSync(`src/messages/${language}/${file}.json`, "utf8")),
  ]);
  return Object.fromEntries(files) as Messages;
}
