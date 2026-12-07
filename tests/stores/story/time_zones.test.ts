import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { join } from "node:path";
import { describe, test } from "node:test";
import { promisify } from "node:util";
import { STAT_SLIDE_SOURCES } from "@/stores/slide_sources";
import type { Zone_Story } from "./zone_story";

const LAST_DAY = "2026-12-03";

/** What 2026-07-01 03:30 UTC is there, and the story day with 25 hours, if clocks change. */
const ZONES: Record<string, Zone_Story["same_moment"] & { long_day?: string }> = {
  "America/New_York": { day: "2026-06-30", part: 3, long_day: "2026-10-31" },
  "Europe/Berlin": { day: "2026-07-01", part: 0, long_day: "2026-10-24" },
  "Asia/Kolkata": { day: "2026-07-01", part: 0 },
  "Pacific/Auckland": { day: "2026-07-01", part: 1, long_day: "2026-04-04" },
  "Pacific/Honolulu": { day: "2026-06-30", part: 2 },
  "Pacific/Kiritimati": { day: "2026-07-01", part: 2 },
};

describe("time zones", { concurrency: true }, () => {
  for (const [zone, { day, part, long_day }] of Object.entries(ZONES)) {
    describe(zone, () => {
      const telling = tell_in(zone);

      test("story days and parts of the day follow the local clock", async () => {
        const story = await telling;
        assert.deepEqual(story.same_moment, { day, part });
        assert.deepEqual(story.wrong_half_hours, []);
      });

      test("clock changes neither add nor remove a day", async () => {
        const { every_half_hour } = await telling;
        const longest = long_day ? { busiest: long_day, videos: 50 } : { busiest: LAST_DAY, videos: 48 };
        assert.deepEqual(every_half_hour, { days: 337, days_opened: 337, ...longest });
      });

      test("a night that goes on after midnight is one day", async () => {
        assert.match(
          (await telling).night,
          /Saturday, Oct 10 110 videos came up, the first at 8:00 PM, the last at 1:18 AM that night\./,
        );
      });

      test("a heart or comment from more than 30 days before the period is worth telling", async () => {
        assert.deepEqual((await telling).evening_before, [
          "Your oldest heart is from May 31, 2026.",
          "Your oldest comment, from May 31, 2026: “hi”",
        ]);
      });

      test("a heart or comment from the next morning is not", async () => {
        assert.deepEqual((await telling).next_morning, []);
      });

      test("the demo has every slide and three characters", async () => {
        const { demo } = await telling;
        assert.deepEqual(demo.slides, ["cover", ...STAT_SLIDE_SOURCES.map((slide) => slide.id)]);
        assert.deepEqual(demo.characters, ["inbox_legend", "color_commentator", "window_shopper"]);
        assert.equal(demo.winner, 2);
      });
    });
  }
});

async function tell_in(zone: string): Promise<Zone_Story> {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ["--import", "tsx", join(import.meta.dirname, "zone_story.ts")],
    { env: { ...process.env, TZ: zone, TSX_TSCONFIG_PATH: join("tests", "tsconfig.json") } },
  );
  return JSON.parse(stdout) as Zone_Story;
}
