import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { to_day } from "@/lib/dashboard/calendar_day";
import { create_day_matcher } from "@/lib/dashboard/day_search";

const september_12 = to_day(new Date(2026, 8, 12, 20, 30));

describe("create_day_matcher", () => {
  for (const query of [
    "Sep 12, 2026",
    "sep 12",
    "12 september",
    "12. September 2026",
    "Saturday",
    "sat sep",
    "2026-09-12",
    "2026-09",
    "2026",
    "September 2026",
  ]) {
    test(`"${query}" finds Saturday, September 12, 2026`, () => {
      assert.equal(create_day_matcher(query)?.(september_12), true);
    });
  }

  for (const query of ["Sep 1", "Sep 2", "Oct 12", "sunday", "2025", "2026-09-11", "2026-10", "Sep 12, 2025"]) {
    test(`"${query}" doesn't`, () => {
      assert.equal(create_day_matcher(query)?.(september_12), false);
    });
  }

  test("is null for what can't be a date", () => {
    for (const query of ["", "  ", "https://www.tiktokv.com/share/video/7704943713442148700/", "7704943713442148700"]) {
      assert.equal(create_day_matcher(query), null);
    }
  });
});
