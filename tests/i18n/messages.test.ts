import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { describe, test } from "node:test";
import { list_message_choices, list_message_names } from "@/i18n/format_message";
import { LANGUAGES, LANGUAGE_CODES, find_language, localize_path } from "@/i18n/languages";
import { read_messages } from "../use_language";

type Files = Record<string, Record<string, string>>;

const english = read_messages("en") as Files;

/** A slide's three texts are read as one sentence, so in other languages a value can be in another one of them. */
const SLIDE_TEXT = /^(\w+?)_(kicker|headline|text)(?:_|$)/;

describe("messages", () => {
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
  }

  test("notes are about texts that exist", () => {
    for (const name of readdirSync("src/i18n/notes")) {
      const notes = JSON.parse(readFileSync(`src/i18n/notes/${name}`, "utf8")) as Record<string, string>;
      const texts = english[name.replace(".json", "")] ?? {};
      assert.deepEqual(
        Object.keys(notes).filter((key) => !(key in texts)),
        [],
        name,
      );
    }
  });

  test("every English text is used", () => {
    const code = readdirSync("src", { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => readFileSync(`src/${file}`, "utf8"))
      .join("\n");
    const built = [...code.matchAll(/`([a-z]+\.[a-z_]*\$\{[^`]*)`/g)].map(
      (match) => new RegExp(`^${match[1]!.replace(/\$\{[^}]*\}/g, "[a-z0-9_]+").replaceAll(".", "\\.")}$`),
    );
    const is_used = (key: string) => code.includes(`"${key}"`) || built.some((pattern) => pattern.test(key));
    const keys = Object.entries(english).flatMap(([file, texts]) => Object.keys(texts).map((key) => `${file}.${key}`));
    assert.deepEqual(
      keys.filter((key) => !is_used(key)),
      [],
    );
  });
});

describe("languages", () => {
  test("have their own addresses, apart from English", () => {
    assert.equal(localize_path("en", "/terms"), "/terms");
    assert.equal(localize_path("de", "/"), "/de");
    assert.equal(localize_path("de", "/terms"), "/de/terms");
    assert.equal(localize_path("de", "/usage#troubleshooting"), "/de/usage#troubleshooting");
    assert.equal(localize_path("de", "/#privacy"), "/de#privacy");
  });

  test("have their own pictures on the home page", () => {
    const pictures = ["card.webp", "feed.webp", "hours.webp", "likes.webp", "video_age.webp"];
    for (const language of LANGUAGE_CODES) {
      assert.deepEqual(readdirSync(`public/story_preview/${language}`).sort(), pictures, language);
    }
  });

  test("are found in the order of the visitor's settings", () => {
    assert.equal(find_language(["is-IS", "de-AT", "en"]), "de");
    for (const tag of ["zh-TW", "zh-HK", "zh-Hant", "zh-Hant-MO"]) assert.equal(find_language([tag]), "zh-hant", tag);
    for (const tag of ["zh", "zh-CN", "zh-Hans-HK"]) assert.equal(find_language([tag]), "zh", tag);
    assert.deepEqual(
      ["tl", "nb-NO", "nn", "iw"].map((tag) => find_language([tag])),
      ["fil", "no", "no", "he"],
    );
    assert.equal(find_language(["en-GB", "de"]), "en");
    assert.equal(find_language(["is"]), null);
    assert.equal(find_language(["constructor"]), null);
  });

  test("close to the visitor's are better than English that comes later, but not than another one of theirs", () => {
    assert.equal(find_language(["jv-ID"]), "id");
    assert.equal(find_language(["ca-ES", "ca", "en-US", "en"]), "es");
    assert.equal(find_language(["ca", "fr", "en"]), "fr");
    assert.equal(find_language(["en", "ca"]), "en");
    assert.equal(find_language(["is", "en", "ca"]), "en");
  });
});
