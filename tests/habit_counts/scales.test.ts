import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { LANGUAGE_CODES } from "@/i18n/languages";
import { describe_step } from "@/lib/habit_counts/describe_step";
import { Habit_Share_Schema, SCALES, SCALE_IDS, get_step } from "@/lib/habit_counts/scales";
import { tidy } from "../stores/story/made_up_people";
import { use_language } from "../use_language";

afterEach(() => use_language("en"));

describe("the scales for habits", () => {
  test("a number becomes the range it is in", () => {
    const tell = (id: keyof typeof SCALES, value: number) => tidy(describe_step(id, get_step(id, value)));
    assert.equal(tell("likes", 1 / 9), "1 in 8 to 12 videos");
    assert.equal(tell("likes", 1 / 8), "1 in 5 to 8 videos");
    assert.equal(tell("likes", 0), "none");
    assert.equal(tell("likes", 1 / 90_000), "fewer than 1 in 1,000 videos");
    assert.equal(tell("likes", 0.9), "1 in 2 videos or more");
    assert.equal(tell("pace", 7.2), "6 to 8 seconds");
    assert.equal(tell("new_videos", 33), "30 to 40%");
    assert.equal(tell("received", 200), "160 a week or more");
    assert.equal(tell("searches", 2.5), "2 to 3 on a day with TikTok");
    assert.equal(tell("posts", 0), "none");
    assert.equal(tell("posts", 0.1), "less than 0.2 a month");
    assert.equal(tell("old_videos", 0), "less than 1%");
  });

  test("every step has words of its own, and the edges only go up", () => {
    for (const id of SCALE_IDS) {
      const { edges } = SCALES[id];
      assert.deepEqual(
        edges,
        [...edges].sort((a, b) => a - b),
      );
      for (const language of LANGUAGE_CODES) {
        use_language(language);
        const texts: string[] = [0, ...edges].map((value) => describe_step(id, get_step(id, value)));
        assert.equal(new Set(texts).size, edges.length + 1, `${language} ${id}`);
        assert.doesNotMatch(texts.join(), /NaN|undefined|∞/);
      }
    }
  });

  test("the edges of a scale never change: people are counted on its steps", () => {
    const write = (edge: number) => (edge === Number.MIN_VALUE ? "any" : +edge.toPrecision(3));
    const edges = SCALE_IDS.map((id) => `${id} ${SCALES[id].edges.map(write).join(" ")}`);
    assert.deepEqual(edges, [
      "likes any 0.001 0.002 0.005 0.01 0.02 0.0333 0.05 0.0833 0.125 0.2 0.333 0.5",
      "pace 2 3 4 5 6 8 10 12 15 20 30 45",
      "comments any 0.00002 0.00005 0.0001 0.0002 0.0005 0.001 0.002 0.005 0.01 0.02 0.05 0.1",
      "sent any 0.0002 0.001 0.002 0.005 0.01 0.02 0.0333 0.05 0.0833 0.125 0.2",
      "received any 0.2 0.5 1 2 5 10 20 40 80 160",
      "saves any 0.0002 0.0005 0.001 0.002 0.005 0.01 0.02 0.04 0.0833 0.167",
      "new_videos 5 10 15 20 25 30 40 50 60 75",
      "old_videos 1 2 4 6 10 15 20 30 50",
      "searches any 0.1 0.2 0.5 1 2 3 5 8 12 20 40",
      "posts any 0.2 0.5 1 2 4 8 15 30 60",
    ]);
  });

  test("nothing but steps is accepted", () => {
    const accepts = (value: unknown) => Habit_Share_Schema.safeParse(value).success;
    assert.ok(accepts({ steps: { likes: 0, posts: 8 } }));
    assert.ok(!accepts({ steps: {} }));
    assert.ok(!accepts({ steps: { likes: 14 } }));
    assert.ok(!accepts({ steps: { likes: 0.11 } }));
    assert.ok(!accepts({ steps: { likes: "someone" } }));
    assert.ok(!accepts({ steps: { likes: 1, username: 1 } }));
    assert.ok(!accepts({ steps: { likes: 1 }, username: "someone" }));
  });
});
