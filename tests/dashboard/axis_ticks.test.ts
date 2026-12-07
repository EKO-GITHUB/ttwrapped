import assert from "node:assert/strict";
import { test } from "node:test";
import { get_axis_ticks } from "@/lib/dashboard/axis_ticks";

test("get_axis_ticks gives a few round whole numbers that reach the highest value", () => {
  assert.deepEqual(get_axis_ticks(0), [0, 1]);
  assert.deepEqual(get_axis_ticks(0.3), [0, 1]);
  assert.deepEqual(get_axis_ticks(1.4), [0, 1, 2]);
  assert.deepEqual(get_axis_ticks(93.3), [0, 50, 100]);
  assert.deepEqual(get_axis_ticks(112), [0, 50, 100, 150]);
  assert.deepEqual(get_axis_ticks(12_005), [0, 5000, 10_000, 15_000]);

  for (let highest = 0.1; highest < 1e6; highest *= 1.07) {
    const ticks = get_axis_ticks(highest);
    assert.ok(ticks.at(-1)! >= highest, `${highest} fits`);
    assert.ok(ticks.length >= 2 && ticks.length <= 4, `${highest} has ${ticks.length} ticks`);
    assert.ok(ticks.every(Number.isInteger), `${highest} has whole ticks`);
  }
});
