import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { split_at_line_breaks } from "@/components/slideshow/pictures/line_breaks";
import { Language } from "@/i18n/languages";
import { get_letters, set_texts } from "@/i18n/texts";
import { use_language } from "../use_language";

const split = (language: Language, text: string) => {
  set_texts(language, {});
  const pieces = split_at_line_breaks(text);
  assert.equal(pieces.join(""), text);
  return pieces;
};

describe("split_at_line_breaks", () => {
  afterEach(() => use_language("en"));

  test("breaks at spaces, and not at no-break spaces", () => {
    assert.deepEqual(split("en", "One video, 3\u00a0h long."), ["One ", "video, ", "3\u00a0h ", "long."]);
    assert.deepEqual(split("hi", "वीडियो आपकी फ़ीड में आए।"), ["वीडियो ", "आपकी ", "फ़ीड ", "में ", "आए।"]);
  });

  test("breaks Chinese and Japanese between words, with TikTok in one piece", () => {
    const chinese = split("zh", "你打开 TikTok 的天数最多，一直到六月。");
    assert.ok(chinese.length > 5);
    assert.ok(chinese.includes("TikTok "));
    assert.ok(split("ja", "TikTokを開いた日がいちばん多かった月です。").length > 3);
    assert.ok(split("zh-hant", "你打開 TikTok 的天數最多，一直到六月。").length > 3);
    assert.deepEqual(split("th", "วิดีโอขึ้นมาในฟีด 12 ครั้ง"), ["วิดีโอ", "ขึ้น", "มา", "ใน", "ฟีด ", "12 ครั้ง"]);
  });

  test("never begins a line with closing punctuation or ends one with an opening sign", () => {
    const texts = {
      zh: "有一个搜索（看来很重要！）反复出现，它是“化石”。真的？是的、没错：对；好…",
      ja: "ある検索は「36日」も戻ってきました。（きっと、大事なことですね！）スーパーでしょう？",
    } as const;
    for (const [language, text] of Object.entries(texts)) {
      for (const piece of split(language as Language, text)) {
        assert.doesNotMatch(piece, /^[。、，！？：；）」』”…ー]/, piece);
        assert.doesNotMatch(piece, /[（「『“]$/, piece);
      }
    }
  });

  test("keeps numbers with what they count, and dates and times in one piece", () => {
    assert.ok(split("zh", "最长连续61天，从2025年12月7日起。").some((piece) => piece.startsWith("61天")));
    assert.ok(split("zh", "从2025年12月7日起").some((piece) => piece.includes("2025年12月7日")));
    assert.ok(split("zh", "第一个在12:28，出现在 26 条里。").some((piece) => piece === "12:28，"));
    assert.ok(split("zh", "第一个在12:28，出现在 26 条里。").some((piece) => piece.startsWith("26 条")));
    assert.ok(split("ja", "合計です。計36日にわたって").some((piece) => piece.startsWith("計36日")));
    assert.ok(split("ja", "最初は午後5時でした").some((piece) => piece.includes("午後5時")));
  });

  test("keeps Japanese endings with their word, but no phrase too long for a line", () => {
    assert.ok(split("ja", "動画がフィードに流れてきました。").every((piece) => !/^[がに]/.test(piece)));
    for (const piece of split("ja", "いちばんいそがしかったのはいつもとおなじようにきんようびのよるでした")) {
      assert.ok(piece.length <= 9, piece);
    }
  });

  test("keeps Latin words and punctuation in place in browsers without a dictionary", (context) => {
    context.mock.property(Intl, "Segmenter", undefined as never);
    assert.deepEqual(split("zh", "你在TikTok上，36天。"), ["你", "在", "TikTok", "上，", "36天。"]);
  });
});

describe("get_letters", () => {
  afterEach(() => use_language("en"));

  test("has every letter once, without tags and braces, and takes files that aren't loaded as empty", () => {
    set_texts("ru", { player: { title: "<link>да</link> {count}", close: "дай" } } as never);
    assert.equal(get_letters(["player", "story"]), "да countй");
  });
});
