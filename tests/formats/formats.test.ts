import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { build_report } from "@/lib/schema_report/build_report";
import { parse_txt_export } from "@/stores/parse_txt_export";
import { did_subsection_fall_back, get_areas_with_loss } from "@/stores/schema_drift";
import { STAT_SLIDE_SOURCES, is_slide_lost } from "@/stores/slide_sources";
import type { Validated_Sections } from "@/stores/types";
import { validate_sections } from "@/stores/validate_sections";
import { TXT_EXPORTS } from "./txt_exports";

const FORMATS_DIR = join("tests", "formats");

/**
 * A made-up export for every format TikTok is known to have used, named after the month it was seen: two entries in
 * each list the format could have. When TikTok changes something, add a file here instead of editing one, so a change
 * that supports the new format can't break an older one.
 *
 * 2025-11 and 2026-12 are the formats this app was built on. 2026-12-08 is 2026-12 with contents in lists that had been
 * empty in every export before, from the report in issue #6, and 2026-12-11 is that with more of them, from issue #8.
 * 2026-12-19 adds the close friends and muted users from issue #9, 2026-12-24 the AI-Mojis and payment cards from issue
 * #10, and 2026-12-24-live-questions the questions asked in a LIVE from issue #11, which was reported on the same day.
 * 2026-12-26 adds the favorite hashtags from issue #12, and 2026-12-30 the data of a Lemon8 account from issue #13.
 * 2026-12-31 has the LIVE moderators from issue #14 and, like the export reported there, no "Personalized Ads".
 * The older ones follow the structure published in hestiaAI/data-catalog (2022-08), markses/tiktokWrapped (2024-01) and
 * william-spongberg/my-stats (2025-02) on GitHub.
 */
const SKIPPED_SLIDES: Record<string, string[]> = {
  "2022-08": [],
  "2024-01": ["Chats"],
  "2025-02": [],
  "2025-11": [],
  "2026-12": [],
  "2026-12-08": [],
  "2026-12-11": [],
  "2026-12-19": [],
  "2026-12-24": [],
  "2026-12-24-live-questions": [],
  "2026-12-26": [],
  "2026-12-30": [],
  "2026-12-31": [],
};

/** The same for TXT exports, which are in txt_exports.ts. */
const SKIPPED_SLIDES_OF_TXT: Record<keyof typeof TXT_EXPORTS, string[]> = {
  "2021-12 TXT": [],
  "2026-06 TXT in Dutch": [],
  "2026-11 TXT": [],
  "2026-11 TXT in British English": [],
};

const WITHOUT_POSTS = ["2022-08", "2026-06 TXT in Dutch"];

/**
 * TikTok lets people ask for only some of their data, and a file of that kind lacks whole top-level keys. Every choice of
 * them is tried in the formats of the last two layouts. Issue #7 was such a file.
 */
const PARTIAL_FORMATS = ["2025-11", "2026-12-08"];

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
      const data: unknown = JSON.parse(readFileSync(join(FORMATS_DIR, `${name}.json`), "utf8"));
      check_export(name, validate_sections(data), skipped_slides);
    });
  }

  for (const name of PARTIAL_FORMATS) {
    test(`asks for no report about an export from ${name} with only some of the data`, () => {
      const data: Record<string, unknown> = JSON.parse(readFileSync(join(FORMATS_DIR, `${name}.json`), "utf8"));
      const keys = Object.keys(data);
      for (let chosen = 1; chosen < 2 ** keys.length; chosen++) {
        const part = Object.fromEntries(
          keys.filter((_, index) => chosen & (1 << index)).map((key) => [key, data[key]]),
        );
        assert.deepEqual(build_report(validate_sections(part).schema_issues).items, [], Object.keys(part).join(", "));
      }
    });
  }

  for (const [name, files] of Object.entries(TXT_EXPORTS)) {
    test(`reads an export from ${name}`, () => {
      const skipped_slides = SKIPPED_SLIDES_OF_TXT[name as keyof typeof TXT_EXPORTS];
      check_export(name, validate_sections(parse_txt_export(files), "txt"), skipped_slides);
    });
  }
});

function check_export(name: string, result: Validated_Sections, skipped_slides: string[]) {
  const { schema_issues, your_activity, comment, profile, app_settings } = result;

  assert.deepEqual(get_areas_with_loss(schema_issues, "all"), []);
  assert.deepEqual(get_areas_with_loss(schema_issues, "some"), []);
  assert.deepEqual(build_report(schema_issues).items, []);
  assert.deepEqual(
    STAT_SLIDE_SOURCES.filter((slide) =>
      is_slide_lost(slide, (ref) => did_subsection_fall_back(schema_issues, ref)),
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
  assert.ok(
    lists.commented?.every(([, text]) => !/^(photo|foto|url)\b/im.test(text ?? "")),
    "no other field ended up in a comment",
  );
  for (const [list, items] of Object.entries(lists)) {
    assert.equal(items?.length, 2, list);
    assert.ok(items.flat().every(Boolean), `${list} has no blanks`);
  }
  assert.equal(profile?.["Profile Info"].ProfileMap.userName, "me");

  if (!skipped_slides.includes("Chats")) {
    const chats = Object.values(result.direct_message?.["Direct Messages"].ChatHistory ?? {});
    assert.deepEqual(
      chats.map((messages) => messages.length),
      [2, 2],
    );
  }
  if (!WITHOUT_POSTS.includes(name)) {
    assert.deepEqual(
      result.post?.Posts.VideoList.map((post) => post.Likes),
      ["10", "20"],
    );
  }
}
