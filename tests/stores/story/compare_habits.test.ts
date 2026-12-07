import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  Habit_Counts,
  Habit_Counts_Schema,
  MIN_PEOPLE,
  SCALES,
  SCALE_IDS,
  get_step,
  map_scales,
} from "@/lib/habit_counts/scales";
import {
  HABIT_TOTALS,
  describe_bars,
  describe_comparison,
  get_compared_score,
  get_share_below,
} from "@/stores/story/compare_habits";
import { get_habit_steps } from "@/stores/story/habit_values";
import { like, scroll, tell_story } from "./made_up_people";

const views = scroll({ days: 30, per_day: 10 });
const tell = (likes: number) => tell_story({ views, likes: like(views, likes) }).stats;

/** 999 people, from a heart for nearly no video to one for every second. */
const crowd = Array.from({ length: 999 }, (_, index) => 0.5 * ((index + 1) / 1000) ** 2);

describe("comparing habits with other people", () => {
  test("the committed totals are empty or have enough people on every scale", () => {
    const { people, counts } = HABIT_TOTALS;
    if (!counts) return assert.equal(people, 0);
    assert.ok(Habit_Counts_Schema.safeParse(counts).success);
    for (const id of SCALE_IDS) assert.ok(sum(counts[id]) >= MIN_PEOPLE && sum(counts[id]) <= people, id);
  });

  test("the share of people below somebody is about right, although only ranges are known", () => {
    const counts = count_crowd().likes;
    for (const value of [0.0007, 0.004, 0.02, 0.06, 0.1, 0.21, 0.4, 0.49]) {
      const exact = crowd.filter((other) => other < value).length / crowd.length;
      assert.ok(Math.abs(get_share_below("likes", value, counts) - exact) < 0.03, `${value}: ${exact}`);
    }
  });

  test("a habit stands out when at most a quarter go further and is full when 5% do, at both ends", () => {
    const counts = count_crowd();
    const score = (likes: number, end: "more" | "less") =>
      get_compared_score({ scale: "likes", end }, tell(likes), counts) ?? NaN;
    // 300 videos came up. Three quarters of the crowd like fewer than 28 in 100 of them, 95% fewer than 45.
    assert.ok(score(81, "more") < 0 && score(90, "more") > 0);
    assert.ok(score(129, "more") < 1 && score(141, "more") > 1);
    assert.ok(score(12, "less") < 0 && score(6, "less") > 0);
    assert.ok(Number.isFinite(score(0, "less")) && Number.isFinite(score(300, "more")));
  });

  test("without totals or a number to compare, the fixed limits stay", () => {
    assert.equal(get_compared_score({ scale: "likes", end: "more" }, tell(60), null), null);
    const { stats } = tell_story({ views });
    assert.equal(get_compared_score({ scale: "likes", end: "more" }, { ...stats, likes: null }, count_crowd()), null);
  });

  test("the texts say what the bars mean", () => {
    const totals = { people: 1234, counts: count_crowd() };
    assert.match(describe_bars({ people: 0, counts: null }), /^Three bars stand out/);
    assert.match(describe_bars(totals), /top quarter/);
    assert.match(describe_comparison({ people: 0, counts: null }), /not whether others go further/);
    assert.match(describe_comparison(totals), /1,234 people/);
  });
});

describe("what somebody can share about their habits", () => {
  test("is a step on each scale their file says something about", () => {
    const stats = tell(60);
    const steps = get_habit_steps(stats);
    assert.equal(steps?.likes, get_step("likes", 0.2));
    for (const id of SCALE_IDS) {
      const step = steps?.[id];
      assert.ok(step === undefined || (Number.isInteger(step) && step >= 0 && step <= SCALES[id].edges.length), id);
    }
    assert.ok(!("likes" in (get_habit_steps({ ...stats, likes: null }) ?? {})));
  });

  test("needs four weeks and a watch history", () => {
    assert.equal(get_habit_steps(tell_story({ views: scroll({ days: 20, per_day: 20 }) }).stats), null);
    assert.equal(get_habit_steps({ ...tell(60), watch: null }), null);
  });
});

function count_crowd(): Habit_Counts {
  const counts = map_scales((id) => SCALES[id].edges.map(() => 0).concat(0));
  for (const value of crowd) counts.likes[get_step("likes", value)]! += 1;
  return counts;
}

function sum(counts: number[]) {
  return counts.reduce((total, count) => total + count, 0);
}
