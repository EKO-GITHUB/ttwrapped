import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { Habit_Share_Schema, SCALES, SCALE_IDS, describe_step, get_step } from "@/lib/habit_counts/scales";

describe("the scales for habits", () => {
  test("a number becomes the range it is in", () => {
    const tell = (id: keyof typeof SCALES, value: number) => describe_step(id, get_step(id, value));
    assert.equal(tell("likes", 1 / 9), "1 in 8 to 12 videos");
    assert.equal(tell("likes", 1 / 8), "1 in 5 to 8 videos");
    assert.equal(tell("likes", 0), "fewer than 1 in 1,000 videos");
    assert.equal(tell("likes", 0.9), "1 in 2 videos or more");
    assert.equal(tell("pace", 7.2), "6 to 8 seconds");
    assert.equal(tell("new_videos", 33), "30 to 40%");
    assert.equal(tell("posts", 0), "less than 0.5 a month");
  });

  test("every step has words of its own, and the edges only go up", () => {
    for (const id of SCALE_IDS) {
      const { edges } = SCALES[id];
      assert.deepEqual(
        edges,
        [...edges].sort((a, b) => a - b),
      );
      const texts = [0, ...edges].map((value) => describe_step(id, get_step(id, value)));
      assert.equal(new Set(texts).size, edges.length + 1);
      assert.doesNotMatch(texts.join(), /NaN|undefined|Infinity/);
    }
  });

  test("nothing but steps is accepted", () => {
    const accepts = (value: unknown) => Habit_Share_Schema.safeParse(value).success;
    assert.ok(accepts({ v: 1, steps: { likes: 0, posts: 8 } }));
    assert.ok(!accepts({ v: 1, steps: {} }));
    assert.ok(!accepts({ v: 2, steps: { likes: 0 } }));
    assert.ok(!accepts({ v: 1, steps: { likes: 13 } }));
    assert.ok(!accepts({ v: 1, steps: { likes: 0.11 } }));
    assert.ok(!accepts({ v: 1, steps: { likes: "someone" } }));
    assert.ok(!accepts({ v: 1, steps: { likes: 1, username: 1 } }));
    assert.ok(!accepts({ v: 1, steps: { likes: 1 }, username: "someone" }));
  });
});
