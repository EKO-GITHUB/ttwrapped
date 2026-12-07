import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { other_names, section_configs } from "@/stores/constants";
import { get_txt_subsection, parse_txt_export } from "@/stores/parse_txt_export";
import { to_loose_name } from "@/stores/read_value";
import { did_subsection_fall_back, get_areas_with_loss } from "@/stores/schema_drift";
import { validate_sections } from "@/stores/validate_sections";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";
import { TXT_EXPORTS } from "../formats/txt_exports";

describe("get_txt_subsection", () => {
  test("goes by the file's name only, in any folder and as a second copy", () => {
    for (const path of [
      "Watch History.txt",
      "TikTok/Your Activity/Watch History.txt",
      "TikTok\\Activity\\watch_history.TXT",
      "Watch History (1).txt",
      "Watch History_2.txt",
      "Watch History copy.txt",
      "Watch History - Copy (2).txt",
      "Watch History (no UTC).txt",
      "Watch History - 2026.txt",
      "Watch History 2.txt",
      "Browsing History.txt",
      "Kijkgeschiedenis.txt",
    ]) {
      assert.equal(get_txt_subsection(path), "Watch History", path);
    }
    assert.equal(get_txt_subsection("Likes and Favourites/Favourite Videos.txt"), "Favorite Videos");
    assert.equal(get_txt_subsection("Favoriete video’s.txt"), "Favorite Videos");
    assert.equal(get_txt_subsection("Wiedergabeverlauf.txt"), null);
    assert.equal(get_txt_subsection("notes.txt"), null);
  });

  test("no two subsections, nor their other names, are spelled alike", () => {
    const names = Object.values(TikTok_Data_Schema.shape).flatMap((section) => Object.keys(section.shape));
    const spellings = names.flatMap((name) => [name, ...(other_names.get(name) ?? [])]).map(to_loose_name);
    assert.deepEqual(
      spellings.filter((spelling, index) => spellings.indexOf(spelling) !== index),
      [],
    );
  });
});

describe("parse_txt_export", () => {
  test("keeps text people wrote whole, over blank lines and lines that look like a label", () => {
    const { comment, post, profile, direct_message } = read(TXT_EXPORTS["2026-11 TXT"]);
    assert.deepEqual(
      comment?.Comments.CommentsList.map((item) => item.comment),
      ["first line\nRecipe: second line\n\nlast line", ":) nice"],
    );
    assert.deepEqual(
      post?.Posts.VideoList.map((item) => [item.Title, item.Link]),
      [
        ["a title", "https://example.com/photo-1.jpg"],
        ["over\ntwo lines", "https://example.com/video.mp4"],
      ],
    );
    assert.equal(profile?.["Profile Info"].ProfileMap.bioDescription, "first line\nsecond line");
    assert.deepEqual(direct_message?.["Direct Messages"].ChatHistory["Chat History with friend_1:"], [
      { Date: "2026-11-02 20:02:00", From: "me", Content: "see you there" },
      { Date: "2026-11-01 20:01:00", From: "friend_1", Content: "first line\n\nNote: third line" },
    ]);
  });

  test("takes a label it doesn't know for a field only when most records have it", () => {
    const record = (comment: string) => `Date: 2026-11-01 20:01:00 UTC\nComment: ${comment}\nMood: happy\n`;
    const text = [record("one"), record("two\nPS: more"), record("three")].join("\n");
    const { comment } = read([{ path: "Comments.txt", text }]);
    assert.deepEqual(
      comment?.Comments.CommentsList.map((item) => item.comment),
      ["one", "two\nPS: more", "three"],
    );
  });

  test("reads single values, lists and nested settings", () => {
    const { your_activity, app_settings, profile, ads_and_data } = read(TXT_EXPORTS["2026-11 TXT"]);
    const settings = app_settings?.Settings.SettingsMap;
    assert.deepEqual(your_activity?.["Activity Summary"]?.ActivitySummaryMap, {
      videosCommentedOnSinceAccountRegistration: 34,
      videosSharedSinceAccountRegistration: 56,
      videosWatchedToTheEndSinceAccountRegistration: 1200,
    });
    assert.equal(settings?.["Private Account"], "Disabled");
    assert.deepEqual(settings?.["Content Preferences"], {
      "Keyword filters for videos in Following feed": [],
      "Keyword filters for videos in For You feed": ["spoilers", "spiders"],
    });
    assert.equal(profile?.["Profile Info"].ProfileMap.followerCount, 2);
    assert.equal(profile?.["Profile Info"].ProfileMap.displayName, "Me Myself");
    assert.equal(ads_and_data?.["Ad Interests"]?.AdInterestCategories, "Food & Drink|Travel");
  });

  test("writes dates and missing values like the JSON export", () => {
    const text =
      "\uFEFFDatum: 2026-06-01 20:01:00 UTC\r\nReactie: leuk\r\nFoto: n.v.t.\r\nUrl:\r\nhttps://example.com\r\n";
    const { Comment } = parse_txt_export([{ path: "Reacties.txt", text }]);
    assert.deepEqual(Comment, {
      Comments: {
        CommentsList: [{ date: "2026-06-01 20:01:00", comment: "leuk", photo: "N/A", url: "https://example.com" }],
      },
    });
  });

  test("reads sections without any file as empty, not as unreadable", () => {
    const result = read([{ path: "Watch History.txt", text: "Date: 2026-11-01 20:01:00 UTC\nLink: a" }]);
    assert.ok(section_configs.every(({ key }) => result[`${key}_is_valid`]));
    assert.deepEqual(result.comment?.Comments.CommentsList, []);
    assert.deepEqual(result.tiktok_shop?.["Shopping Cart List"].ShoppingCart, []);
    assert.ok(result.schema_issues.every((issue) => issue.kind === "empty_subsection"));
  });

  test("joins a subsection that comes in more than one file", () => {
    const part = (day: number) => `Date: 2026-11-0${day} 20:00:00 UTC\nLink: https://example.com/${day}`;
    const { your_activity } = read([
      { path: "Watch History_1.txt", text: part(2) },
      { path: "Watch History_2.txt", text: part(1) },
    ]);
    assert.deepEqual(
      your_activity?.["Watch History"].VideoList.map((video) => video.Link),
      ["https://example.com/2", "https://example.com/1"],
    );
  });

  test("tells a subsection without data from one it can't read", () => {
    const likes = { section: "Your Activity", subsection: "Like List" } as const;
    for (const text of ["", "\n", "You have no data in this section\n", "Er staan geen gegevens in dit gedeelte"]) {
      const { schema_issues, your_activity } = read([{ path: "Like List.txt", text }]);
      assert.deepEqual(get_areas_with_loss(schema_issues, "all"), [], text);
      assert.equal(did_subsection_fall_back(schema_issues, likes), false, text);
      assert.deepEqual(your_activity?.["Like List"].ItemFavoriteList, [], text);
    }
    for (const text of ["some\nother layout", "Gesehen: 2026-11-01\nAdresse: https://example.com"]) {
      const { schema_issues } = read([{ path: "Like List.txt", text }]);
      assert.deepEqual(get_areas_with_loss(schema_issues, "all"), ["Your Activity › Like List"], text);
    }
    const { schema_issues } = read([{ path: "Watch History.txt", text: "" }]);
    assert.ok(did_subsection_fall_back(schema_issues, likes), "a missing file");
  });

  test("reads messages with labels, and doesn't take >>> in a message for a new chat", () => {
    const text = `>>> Chat History with a::
[2026-11-01 20:01:00 UTC] a: look
>>> this

>>> Chat History with b::
Date: 2026-11-01 20:02:00 UTC
From: b
Content: hi
`;
    const { direct_message } = read([{ path: "Direct Messages.txt", text }]);
    assert.deepEqual(direct_message?.["Direct Messages"].ChatHistory, {
      "Chat History with a:": [{ Date: "2026-11-01 20:01:00", From: "a", Content: "look\n>>> this" }],
      "Chat History with b:": [{ Date: "2026-11-01 20:02:00", From: "b", Content: "hi" }],
    });
  });
});

function read(files: { path: string; text: string }[]) {
  return validate_sections(parse_txt_export(files), "txt");
}
