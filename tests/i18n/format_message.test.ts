import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { format_message, format_rich_message, list_message_choices, list_message_names } from "@/i18n/format_message";

const english = { locale: "en-US", is_rtl: false };

describe("format_message", () => {
  test("puts values in and formats numbers", () => {
    assert.equal(format_message("{name} has {count}", { name: "Mia", count: 12345.67 }, english), "Mia has 12,345.7");
    assert.equal(format_message("{count}", { count: 1234 }, { locale: "de", is_rtl: false }), "1.234");
  });

  test("chooses the plural of the language and keeps a count with its noun", () => {
    const message = "{count, plural, =0 {none} one {# video} other {# videos}} came up";
    assert.equal(format_message(message, { count: 0 }, english), "none came up");
    assert.equal(format_message(message, { count: 1 }, english), "1\u00a0video came up");
    assert.equal(format_message(message, { count: 2000 }, english), "2,000\u00a0videos came up");
    const russian = "{count, plural, one {# видео А} few {# видео Б} many {# видео В} other {# видео Г}}";
    const say = (count: number) => format_message(russian, { count }, { locale: "ru", is_rtl: false }).at(-1);
    assert.deepEqual([1, 3, 5, 21, 1.5].map(say), ["А", "Б", "В", "А", "Г"]);
  });

  test("chooses by a word, also inside a plural", () => {
    const message = "{count, plural, one {{who, select, me {my # like} other {your # like}}} other {# likes}}";
    assert.equal(format_message(message, { count: 1, who: "me" }, english), "my 1\u00a0like");
    assert.equal(format_message(message, { count: 1, who: "you" }, english), "your 1\u00a0like");
  });

  test("keeps names apart from a right-to-left sentence", () => {
    assert.equal(
      format_message("من {name}", { name: "mia.k" }, { locale: "ar", is_rtl: true }),
      "من \u2068mia.k\u2069",
    );
  });

  test("keeps signs after a Latin word and Hebrew prefixes where they belong", () => {
    const say = (message: string, locale = "he", is_rtl = true) =>
      format_message(message, { count: 50, app: "X" }, { locale, is_rtl });
    assert.equal(say("מחוץ ל-TikTok, {count} מהם"), "מחוץ ל-\u2060TikTok\u200f, 50 מהם");
    assert.equal(say("ב-{app}"), "ב-\u2060\u2068X\u2069");
    assert.equal(say("TikTok: JSON", "ar"), "TikTok\u200f: JSON");
    assert.equal(say("EU-U.S. Data"), "EU-U.S. Data");
    assert.equal(say("TikTok, {count}", "de", false), "TikTok, 50");
  });

  test("gives tags to the caller", () => {
    const parts = format_rich_message<{ tag: string; children: unknown[] }>(
      "Read <link>the {what}</link>.",
      { what: "study" },
      english,
      (tag, children) => ({ tag, children }),
    );
    assert.deepEqual(parts, ["Read ", { tag: "link", children: ["the study"] }, "."]);
  });

  test("says what is wrong", () => {
    for (const message of ["{a", "a}", "{a, plural, one {x}}", "<b>x", "{A}", "{a, number}"]) {
      assert.throws(() => format_message(message, { a: 1 }, english), /can't be read/, message);
    }
    assert.throws(() => format_message("{a}", {}, english), /needs "a"/);
  });

  test("lists what a message needs", () => {
    const message = "<b>{name}</b> {count, plural, one {# of {all}} other {#}}";
    assert.deepEqual(list_message_names(message), ["<b>", "all", "count", "name"]);
    assert.deepEqual(list_message_choices(message), [{ name: "count", is_plural: true, options: ["one", "other"] }]);
  });

  test("a sentence that ends with a date or time has one period", () => {
    const say = (message: string, date: string, is_rtl = false) =>
      format_message(message, { date }, { locale: "de", is_rtl });
    assert.equal(say("Am {date}.", "3. Dez."), "Am 3. Dez.");
    assert.equal(say("Am {date}.", "3. Mai"), "Am 3. Mai.");
    assert.equal(say("Am {date}...", "3. Dez."), "Am 3. Dez....");
    assert.equal(say("{date}. Danach nichts.", "3. Dez."), "3. Dez. Danach nichts.");
    assert.equal(say("{date}.", "5 p.m.", true), "\u20685 p.m.\u2069");
  });

  test("a name in Arabic or Hebrew is isolated in a sentence that runs the other way", () => {
    const say = (name: string) => format_message("{name}, 3 times", { name }, { locale: "en", is_rtl: false });
    assert.equal(say("سارة"), "\u2068سارة\u2069, 3 times");
    assert.equal(say("Sara"), "Sara, 3 times");
  });

  test("the plural fits the number that is shown", () => {
    const say = (count: number) =>
      format_message(
        "{count, plural, one {# видео-один} few {# видео-два} many {# видео-пять} other {# видео-дробь}}",
        { count },
        { locale: "ru", is_rtl: false },
      );
    assert.equal(say(5.02), "5\u00a0видео-пять");
    assert.equal(say(5.2), "5,2\u00a0видео-дробь");
  });

  test("Italian articles are shortened before numbers that begin with a vowel", () => {
    const say = (message: string, date: string | number) =>
      format_message(message, { date }, { locale: "it", is_rtl: false });
    assert.equal(say("Dal {date}", "7 giugno"), "Dal 7 giugno");
    assert.equal(say("Dal {date}", "8 giugno"), "Dall'8 giugno");
    assert.equal(say("fino al {date}.", "11 giugno"), "fino all'11 giugno.");
    assert.equal(say("Il {date}% del feed", 80), "L'80% del feed");
    assert.equal(say("il {date}%", 18), "il 18%");
    assert.equal(say("nel {date}", 110), "nel 110");
    assert.equal(say("Al {date}", 8000), "All'8000");
    assert.equal(say("“{date}”", "ci vediamo il 8"), "“ci vediamo il 8”");
  });

  test("a line never breaks before a sign that has a space", () => {
    const say = (message: string) => format_message(message, { count: 5 }, { locale: "fr", is_rtl: false });
    assert.equal(say("« Oui » : {count} % ?"), "«\u00a0Oui\u00a0»\u00a0: 5\u00a0%\u00a0?");
    assert.equal(say("Блок — {count}"), "Блок\u00a0— 5");
  });
});
