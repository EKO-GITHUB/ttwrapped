import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { DEMO_CHATS, DEMO_USER_NAME } from "@/demo_data_generator/demo_texts";
import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import { STAT_SLIDE_SOURCES } from "@/stores/slide_sources";
import { at, tell_story_of } from "./made_up_people";

describe("the demo", () => {
  const load = () => tell_story_of(generate_demo_data(), Date.now());

  test("tells the same story on every load", () => {
    assert.deepEqual(load().all_strings(), load().all_strings());
  });

  test("has every slide and three characters all year, also just after midnight", (context) => {
    for (const now of [at(2027, 1, 1, 0, 5), at(2027, 3, 29, 9), at(2027, 7, 15, 23, 55), at(2028, 2, 29, 12)]) {
      context.mock.timers.enable({ apis: ["Date"], now });
      const { slides, characters } = load();
      context.mock.timers.reset();
      assert.deepEqual(slides, ["cover", ...STAT_SLIDE_SOURCES.map((slide) => slide.id)]);
      assert.deepEqual(characters, ["inbox_legend", "color_commentator", "window_shopper"]);
    }
  });

  test("shows its invented names on screen only", () => {
    const { slide_strings, card_strings } = load();
    assert.ok(slide_strings("you").includes(`@${DEMO_USER_NAME}`));
    const names = [DEMO_USER_NAME, ...DEMO_CHATS.map((chat) => chat.name), "@"];
    for (const text of [...slide_strings("me"), ...card_strings("with_totals"), ...card_strings("without_totals")]) {
      assert.ok(!names.some((name) => text.includes(name)), text);
    }
  });
});
