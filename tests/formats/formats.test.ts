import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { build_report } from "@/lib/schema_report/build_report";
import { did_subsection_fall_back, get_areas_with_loss } from "@/stores/schema_drift";
import { STAT_SLIDE_SOURCES } from "@/stores/slide_sources";
import { validate_sections } from "@/stores/validate_sections";

const FORMATS_DIR = join("tests", "formats");

/**
 * A made-up export for every format TikTok is known to have used, named after the month it was seen: two entries in
 * each list the format could have. When TikTok changes something, add a file here instead of editing one, so a change
 * that supports the new format can't break an older one.
 *
 * 2025-11 and 2026-12 are the formats this app was built on. The older ones follow the structure published in
 * hestiaAI/data-catalog (2022-08), markses/tiktokWrapped (2024-01) and william-spongberg/my-stats (2025-02) on GitHub.
 */
const SKIPPED_SLIDES: Record<string, string[]> = {
  "2022-08": ["Overview"],
  "2024-01": ["Direct messages"],
  "2025-02": [],
  "2025-11": [],
  "2026-12": [],
};

describe("export formats", () => {
  test("every format in the folder is tested", () => {
    const files = readdirSync(FORMATS_DIR).filter((file) => file.endsWith(".json"));
    assert.deepEqual(
      files.sort(),
      Object.keys(SKIPPED_SLIDES)
        .map((name) => `${name}.json`)
        .sort(),
    );
  });

  for (const [name, skipped_slides] of Object.entries(SKIPPED_SLIDES)) {
    test(`reads an export from ${name}`, () => {
      const result = validate_sections(JSON.parse(readFileSync(join(FORMATS_DIR, `${name}.json`), "utf8")));
      const { schema_issues, your_activity, comment, profile, app_settings } = result;

      assert.deepEqual(get_areas_with_loss(schema_issues, "all"), []);
      assert.deepEqual(get_areas_with_loss(schema_issues, "some"), []);
      assert.deepEqual(build_report(schema_issues).items, []);
      assert.deepEqual(
        STAT_SLIDE_SOURCES.filter((slide) =>
          slide.depends_on.some((ref) => did_subsection_fall_back(schema_issues, ref)),
        ).map((slide) => slide.label),
        skipped_slides,
      );

      assert.ok(your_activity);
      const lists = {
        watched: your_activity["Watch History"].VideoList.map((item) => [item.Date, item.Link]),
        liked: your_activity["Like List"].ItemFavoriteList.map((item) => [item.date, item.link]),
        commented: comment?.Comments.CommentsList.map((item) => [item.date, item.comment]),
        followers: your_activity.Follower.FansList.map((item) => [item.Date, item.UserName]),
        following: your_activity.Following.Following.map((item) => [item.Date, item.UserName]),
        blocked: app_settings?.["Block List"].BlockList.map((item) => [item.Date, item.UserName]),
        searched: your_activity.Searches.SearchList.map((item) => [item.Date, item.SearchTerm]),
        shared: your_activity["Share History"].ShareHistoryList.map((item) => [item.Date]),
        logins: your_activity["Login History"].LoginHistoryList.map((item) => [item.Date, item.IP]),
      };
      for (const [list, items] of Object.entries(lists)) {
        assert.equal(items?.length, 2, list);
        assert.ok(items.flat().every(Boolean), `${list} has no blanks`);
      }
      assert.equal(profile?.["Profile Info"].ProfileMap.userName, "me");

      if (!skipped_slides.includes("Direct messages")) {
        const chats = Object.values(result.direct_message?.["Direct Messages"].ChatHistory ?? {});
        assert.deepEqual(
          chats.map((messages) => messages.length),
          [2, 2],
        );
      }
      if (!skipped_slides.includes("Overview")) {
        assert.deepEqual(
          result.post?.Posts.VideoList.map((post) => post.Likes),
          ["10", "20"],
        );
      }
    });
  }
});
