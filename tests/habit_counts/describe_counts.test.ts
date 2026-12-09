import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { SCALES, Scale_Id, map_scales } from "@/lib/habit_counts/scales";
import { describe_counts, find_value } from "@/lib/habit_counts/server/describe_counts";
import { get_share_below } from "@/stores/story/compare_habits";

/** 100 people on each step, or only on one. */
const spread = (id: Scale_Id, only?: number) =>
  Array.from({ length: SCALES[id].edges.length + 1 }, (_, step) => (only === undefined || only === step ? 100 : 0));

describe("pnpm habits:show", () => {
  const batch = { from: "2027-01", people: 1400, counts: map_scales((id) => spread(id)) };
  const lines = describe_counts({ day: "2027-01-20", people_on_day: 12, batches: [batch] });

  test("says how many people shared, and when", () => {
    assert.equal(lines[0], "1,400 people shared their habits. Last on 2027-01-20 (UTC), 12 that day.");
    assert.equal(lines[1], "  From 2027-01: 1,400 people");
  });

  test("has every step of every scale with its people", () => {
    assert.ok(lines.includes("Hearts (likes): 1,400 people"));
    assert.ok(lines.some((line) => /^ {2}1 in 8 to 12 videos +100 +7% {2}█+$/.test(line.replaceAll("\u00a0", " "))));
    const steps = lines.filter((line) => line.endsWith("█"));
    assert.equal(
      steps.length,
      Object.values(SCALES).reduce((sum, { edges }) => sum + edges.length + 1, 0),
    );
  });

  test("compares the fixed limits with those that would fit these people", () => {
    const start = lines.indexOf("  Posts videos");
    assert.deepEqual(lines.slice(start + 1, start + 3), [
      "    3 bars from 4 a month: 45% of them. 25% would be from 18 a month",
      "    5 bars from 30 a month: 18% of them. 5% would be from 60 a month",
    ]);
    assert.ok(lines.includes("  Picky with hearts"));
  });

  test("says whether there are enough people, and where the limits would be only from 500 on", () => {
    assert.match(lines.at(-1) ?? "", /^There are enough .* pnpm habits:update$/);
    const few = { from: "2027-01", people: 1, counts: { likes: spread("likes", 3).map((people) => people / 100) } };
    const about_few = describe_counts({ day: "2027-01-02", people_on_day: 1, batches: [few] });
    assert.match(about_few[0] ?? "", /^1 person shared/);
    assert.ok(about_few.includes("Posts (posts): 0 people"));
    assert.match(about_few.at(-1) ?? "", /^Nobody is compared with them yet: .* 0 of 500 people\.$/);
    const picky = about_few.indexOf("  Picky with hearts");
    assert.deepEqual(about_few.slice(picky + 1, picky + 3), [
      "    3 bars up to 1 in 33 videos: 100% of them",
      "    5 bars up to 1 in 500 videos: 0% of them",
    ]);
  });

  test("finds the value that a part of the people are below", () => {
    for (const share of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      for (const id of ["likes", "pace", "new_videos"] as const) {
        const value = find_value(id, share, spread(id));
        assert.ok(Math.abs(get_share_below(id, value, spread(id)) - share) < 1e-9, `${id} ${share}`);
      }
    }
    assert.equal(find_value("posts", 0.75, spread("posts", 0)), 0);
  });
});
