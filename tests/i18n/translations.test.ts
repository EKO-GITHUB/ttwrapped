import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { list_message_choices, list_message_names } from "@/i18n/format_message";
import { LANGUAGES, LANGUAGE_CODES } from "@/i18n/languages";
import { RESULT_FILES } from "@/i18n/messages";
import { read_messages } from "../use_language";

type Files = Record<string, Record<string, string>>;

const english = read_messages("en") as Files;

/** A slide's three texts are read as one sentence, so in other languages a value can be in another one of them. */
const SLIDE_TEXT = /^(\w+?)_(kicker|headline|text)(?:_|$)/;

/** `pnpm build` runs this file too, so only what must keep a version from going online belongs here. */
describe("translations", () => {
  for (const language of LANGUAGE_CODES) {
    test(`${LANGUAGES[language].name} has every text, with the same values and the plurals it needs`, () => {
      const files = read_messages(language) as Files;
      const plurals = new Intl.PluralRules(LANGUAGES[language].locale).resolvedOptions().pluralCategories;
      const problems: string[] = [];

      for (const [file, texts] of Object.entries(english)) {
        assert.deepEqual(Object.keys(files[file]!), Object.keys(texts), `${language}/${file}.json has other keys`);
        for (const [key, text] of Object.entries(texts)) {
          const message = files[file]![key]!;
          const report = (problem: string) => problems.push(`${file}.${key}: ${problem}`);
          const names = list_message_names(message);
          const slide = file === "story" ? SLIDE_TEXT.exec(key) : null;
          if (text && !message && (!slide || slide[2] === "headline")) report("is empty");
          if (slide) {
            const known = Object.keys(texts).filter((other) => SLIDE_TEXT.exec(other)?.[1] === slide[1]);
            const values = known.flatMap((other) => list_message_names(texts[other]!));
            const unknown = names.filter((name) => !values.includes(name));
            if (unknown.length > 0) report(`has ${unknown.join(", ")}`);
          } else if (names.join() !== list_message_names(text).join()) {
            report(`has ${names.join(", ") || "no values"}`);
          }
          if (message !== message.trim() || /\S {2,}\S/.test(message)) report("has a space too many");

          for (const { name, is_plural, options } of list_message_choices(message)) {
            const missing = is_plural ? plurals.filter((one) => one !== "other" && !options.includes(one)) : [];
            const unknown = is_plural
              ? options.filter((one) => !/^=\d+$/.test(one) && !plurals.includes(one as never))
              : [];
            if (missing.length > 0) report(`{${name}} has no ${missing.join(", ")}`);
            if (unknown.length > 0) report(`{${name}} has ${unknown.join(", ")}, which this language doesn't use`);
          }
        }
      }
      assert.deepEqual(problems, []);
    });

    test(`${LANGUAGES[language].name} loads every text of the results`, async () => {
      const files = read_messages(language) as Files;
      const { default: results } = (await import(`@/messages/${language}/results.ts`)) as { default: Files };
      assert.deepEqual(results, Object.fromEntries(RESULT_FILES.map((file) => [file, files[file]])));
    });
  }
});
