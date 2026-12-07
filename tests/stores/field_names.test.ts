import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { mask_field_name } from "@/stores/field_names";

describe("mask_field_name", () => {
  test("keeps names made of known export terms as they are", () => {
    for (const name of [
      "Group Chat",
      "FavoriteMoviesAndTVList",
      "logistics_tracking_number",
      "Who can see your following list:",
      "AISelfImage",
      "Reposts",
    ]) {
      assert.equal(mask_field_name(name), name);
    }
  });

  test("replaces every other word, number and symbol, and hides how many there were", () => {
    const cases: [string, string][] = [
      ["Zorble Chat History", "? Chat History"],
      ["ZorbleChatList", "?ChatList"],
      ["Chat History with alice_b.99:", "Chat History with ?:"],
      ["Chat History with music fan:", "Chat History with ?:"],
      ["alice bob carol", "?"],
      ["Reward 2026-12-07", "Reward ?"],
      ["Visit evil.example/now", "Visit ?"],
      ["Größe List", "? List"],
      ["12345", "?"],
      ["", "?"],
      [":", "?"],
      ["__proto__", "?"],
      ["List ".repeat(30), "?"],
    ];
    for (const [name, masked] of cases) assert.equal(mask_field_name(name), masked, name);
  });

  test("applying it twice changes nothing", () => {
    for (const name of [
      "_a_List",
      "List--alice",
      "aliceTVbob list_",
      "x1y2 List",
      "? ?List",
      "A?b C:",
      "TVs9Lists",
      " - ",
    ]) {
      const masked = mask_field_name(name);
      assert.equal(mask_field_name(masked), masked, name);
    }
  });
});
