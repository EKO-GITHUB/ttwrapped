import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { get_watch_patterns } from "@/lib/dashboard/watch_patterns";
import { get_watch_views } from "@/lib/dashboard/watch_views";
import { build_state } from "@/stores/build_state";
import { join_exports } from "@/stores/join_exports";
import { File_Error } from "@/stores/load_error";
import { parse_files } from "@/stores/parse_file";
import { type Schema_Issue, did_subsection_fall_back } from "@/stores/schema_drift";
import { calculate_story_stats } from "@/stores/story/calculate_story_stats";
import { validate_sections } from "@/stores/validate_sections";

const NOW = Date.UTC(2026, 11, 5);

describe("join_exports", () => {
  test("joins what both files have of the same time without counting it twice", () => {
    const { sections, watch_gaps } = join_exports([
      read({ views: days("2026-01-01", 120) }),
      read({ views: days("2026-04-01", 100), likes: days("2026-04-01", 3) }),
    ]);
    assert.equal(sections.your_activity?.["Watch History"].VideoList.length, 190);
    assert.equal(sections.your_activity?.["Like List"].ItemFavoriteList.length, 3);
    assert.deepEqual(watch_gaps, []);
  });

  test("changes nothing when a file is chosen twice, also when it has an entry twice", () => {
    const twice = [...days("2026-04-01", 5), ...days("2026-04-01", 5)];
    const once = read({ views: twice, likes: days("2026-04-01", 3) });
    const { sections } = join_exports([once, read({ views: twice, likes: days("2026-04-01", 3) })]);
    assert.deepEqual(sections, once.sections);
  });

  test("takes what can change from the newest file, in whatever order they were chosen", () => {
    const older = read({ views: days("2026-01-01", 30), followers: ["a", "b", "c"] });
    const newer = read({ views: days("2026-01-31", 30), followers: ["a"] });
    for (const exports of [
      [older, newer],
      [newer, older],
    ]) {
      const { sections } = join_exports(exports);
      assert.equal(sections.your_activity?.Follower.FansList.length, 1);
      assert.equal(sections.your_activity?.["Watch History"].VideoList.length, 60);
    }
  });

  test("counts nobody's missing months as days without TikTok", () => {
    const { sections, watch_gaps } = join_exports([
      read({ views: days("2026-01-01", 30) }),
      read({ views: days("2026-06-01", 60) }),
    ]);
    assert.equal(watch_gaps.length, 1);

    const story = calculate_story_stats(sections, NOW, { first: watch_gaps[0]!.first_after, last: Infinity });
    assert.equal(story?.period.days, 60);
    assert.equal(story?.watch?.count, 60);

    const views = get_watch_views(sections.your_activity!["Watch History"].VideoList);
    const patterns = get_watch_patterns(views, watch_gaps);
    assert.equal(patterns?.days_covered, 90);
    assert.equal(patterns?.longest_break, null);
    assert.ok(patterns?.weekdays.every((weekday) => weekday.videos_per_day === 1));
  });

  test("doesn't take a usual pause for missing days", () => {
    const weekly = (first: string) => days(first, 60).filter((_, index) => index % 7 === 0);
    assert.deepEqual(
      join_exports([read({ views: weekly("2026-01-01") }), read({ views: weekly("2026-03-05") })]).watch_gaps,
      [],
    );
    assert.equal(
      join_exports([read({ views: days("2026-01-01", 9) }), read({ views: days("2026-01-15", 9) })]).watch_gaps.length,
      1,
    );
  });

  test("makes the story of the newest part that is long enough", () => {
    const make_story = (newest_days: number) => {
      const a_day = (dates: string[]) => dates.flatMap((date) => new Array<string>(10).fill(date));
      const { sections, watch_gaps } = join_exports([
        read({ views: a_day(days("2026-01-01", 60)) }),
        read({ views: a_day(days("2026-06-01", newest_days)) }),
      ]);
      return build_state(sections, watch_gaps).story_stats?.watch?.count;
    };
    assert.equal(make_story(40), 400);
    assert.equal(make_story(2), 600);
  });

  test("counts a moment once, with and without “ UTC”", () => {
    const { sections } = join_exports([
      read({ views: days("2026-04-01", 5) }),
      read({ views: days("2026-04-01", 5).map((date) => `${date} UTC`) }),
    ]);
    assert.equal(sections.your_activity?.["Watch History"].VideoList.length, 5);
  });

  test("refuses files of two accounts, but not those from before and after a new username", () => {
    const old_name = read({ username: "a", views: days("2026-01-01", 9), likes: days("2025-01-01", 3) });
    const new_name = read({ username: "b", views: days("2026-01-10", 9), likes: days("2025-01-01", 5) });
    const other = read({ username: "c", views: days("2026-01-10", 9), likes: days("2025-02-01", 3) });
    assert.equal(join_exports([old_name, new_name]).sections.profile?.["Profile Info"].ProfileMap.userName, "b");
    assert.throws(() => join_exports([old_name, other]), /different accounts/);
  });

  test("forgets that the newest file lacks something an older one has", () => {
    const without_watch = read({ likes: days("2026-05-01", 3) });
    assert.ok(
      without_watch.sections.schema_issues.some((issue) => "path" in issue && issue.path[0] === "Watch History"),
    );
    const { sections } = join_exports([without_watch, read({ views: days("2026-01-01", 30) })]);
    assert.ok(!sections.schema_issues.some((issue) => "path" in issue && issue.path[0] === "Watch History"));
    assert.equal(sections.your_activity?.["Watch History"].VideoList.length, 30);
  });
});

describe("parse_files", () => {
  const watched = (day: number) => `Date: 2026-11-0${day} 20:01:00 UTC\nLink: https://www.tiktokv.com/share/video/1/\n`;
  const count = (data: unknown) =>
    (data as { "Your Activity": { "Watch History": { VideoList: unknown[] } } })["Your Activity"]["Watch History"]
      .VideoList.length;

  test("reads loose TXT files as one export, and a second file of the same name as another", async () => {
    const parsed = await choose({
      "Watch History.txt": watched(1),
      "Watch History (1).txt": watched(2),
      "Like List.txt": watched(1),
      "Notes.txt": "x",
    });
    assert.deepEqual(
      parsed.map(({ format, data }) => [format, count(data)]),
      [
        ["txt", 1],
        ["txt", 1],
      ],
    );
  });

  test("finds the export in a folder and leaves everything else alone", async () => {
    const parsed = await choose({
      "Downloads/package.json": "{}",
      "Downloads/other.zip": "broken",
      "Downloads/data/TikTok/Your Activity/Watch History.txt": watched(1),
      "Downloads/data/user_data_tiktok.json": '{"Post":{}}',
    });
    assert.deepEqual(parsed.map(({ format }) => format).sort(), ["json", "txt"]);
    await assert.rejects(choose({ "Downloads/package.json": "{}" }), /no TikTok data in this folder/);
    await assert.rejects(choose({}), /no TikTok data in this folder/);
  });

  test("names the file that has a problem", async () => {
    const error = await choose({ "a.json": '{"Post":', "b.json": '{"Post":{}}' }).catch((reason: unknown) => reason);
    assert.ok(error instanceof File_Error);
    assert.match(error.load_error.title, /“a\.json”: .*damaged/);
  });
});

describe("join_exports with files that lack most of an export", () => {
  const full = JSON.parse(readFileSync(join("tests", "formats", "2025-11.json"), "utf8")) as unknown;
  const loose = {
    "Your Activity": { "Watch History": { VideoList: [{ Date: "2026-11-01 20:01:00", Link: "" }] } },
  };
  const older = { sections: validate_sections(full), format: "json" as const };
  const newest = { sections: validate_sections(loose, "txt"), format: "txt" as const };

  test("keeps everything only the older file has", () => {
    const { sections, format } = join_exports([older, newest]);
    assert.equal(format, "mixed");
    for (const key of ["profile", "post", "tiktok_shop", "app_settings", "comment", "direct_message"] as const) {
      assert.deepEqual(sections[key], older.sections[key], key);
    }
    const { Follower, Following, Hashtag } = sections.your_activity!;
    assert.deepEqual([Follower.FansList.length, Following.Following.length, Hashtag.HashtagList.length], [2, 2, 2]);
    const watched = older.sections.your_activity!["Watch History"].VideoList.length;
    assert.equal(sections.your_activity?.["Watch History"].VideoList.length, watched + 1);
  });

  test("says about the older file's parts what was noted there, and nothing else", () => {
    const { sections } = join_exports([older, newest]);
    const describe_issues = (issues: Schema_Issue[]) => issues.map(({ section, kind, path }) => [section, kind, path]);
    const of_comments = (issues: Schema_Issue[]) =>
      describe_issues(issues.filter(({ section }) => section === "Comment"));
    assert.ok(of_comments(newest.sections.schema_issues).length > 0);
    assert.deepEqual(of_comments(sections.schema_issues), of_comments(older.sections.schema_issues));
  });

  test("uses a list of the older file that differs from the schema without losing anything", () => {
    const search = { Date: "2026-05-01 12:00:00", SearchTerm: "cats", Device: "phone" };
    const with_searches = { "Your Activity": { Searches: { SearchList: [search] } } };
    const { sections } = join_exports([
      { sections: validate_sections({ "Your Activity": { Searches: {} } }), format: "json" },
      { sections: validate_sections(with_searches), format: "json" },
    ]);
    assert.equal(sections.your_activity?.Searches.SearchList.length, 1);
    const ref = { section: "Your Activity", subsection: "Searches" } as const;
    assert.equal(did_subsection_fall_back(sections.schema_issues, ref), false);
  });

  test("joins what somebody looked at in the shop, other apps and LIVE", () => {
    const create = (day: number) => {
      const date = `2026-0${day}-01 12:00:00`;
      return {
        sections: validate_sections({
          "TikTok Shop": {
            "Product Browsing History": {
              ProductBrowsingHistories: [
                { product_name: "Mug", shop_name: "a", browsing_date: "2026-01-01 12:00:00" },
                { product_name: "Mug", shop_name: "a", browsing_date: date },
              ],
            },
          },
          "Ads and data": {
            "Off TikTok Activity": {
              OffTikTokActivityDataList: [{ TimeStamp: date, Source: "a.com", Event: "view" }],
            },
          },
          "Tiktok Live": { "Watch Live History": { WatchLiveMap: { [day]: { WatchTime: date, Comments: [] } } } },
        }),
        format: "json" as const,
      };
    };
    const { sections } = join_exports([create(3), create(4)]);
    assert.equal(sections.tiktok_shop?.["Product Browsing History"].ProductBrowsingHistories.length, 3);
    assert.equal(sections.ads_and_data?.["Off TikTok Activity"].OffTikTokActivityDataList.length, 2);
    assert.deepEqual(Object.keys(sections.tiktok_live?.["Watch Live History"].WatchLiveMap ?? {}), ["3", "4"]);
  });
});

type Made_Up = { username?: string; views?: string[]; likes?: string[]; followers?: string[] };

function read({ username = "me", views, likes = [], followers = [] }: Made_Up) {
  const to_link = (date: string) => `https://www.tiktokv.com/share/video/${Date.parse(date.slice(0, 19))}/`;
  const data = {
    Profile: { "Profile Info": { ProfileMap: { userName: username } } },
    "Your Activity": {
      "Watch History": views ? { VideoList: views.map((date) => ({ Date: date, Link: to_link(date) })) } : {},
      "Like List": { ItemFavoriteList: likes.map((date) => ({ date, link: to_link(date) })) },
      Follower: { FansList: followers.map((UserName) => ({ Date: "2026-01-01 00:00:00", UserName })) },
    },
  };
  return { sections: validate_sections(data), format: "json" as const };
}

/** One entry a day at noon UTC. */
function days(first: string, length: number) {
  const start = Date.parse(`${first}T12:00:00Z`);
  return Array.from({ length }, (_, index) =>
    new Date(start + index * 86_400_000).toISOString().slice(0, 19).replace("T", " "),
  );
}

function choose(files: Record<string, string>) {
  return parse_files(
    Object.entries(files).map(([path, text]) => ({ file: new File([text], path.split("/").at(-1)!), path })),
    async () => {},
  );
}
