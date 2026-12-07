import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { get_tiktok_link } from "@/components/slideshow/get_tiktok_link";
import { STAT_SLIDE_SOURCES, Slide_Id } from "@/stores/slide_sources";
import {
  Person,
  at,
  chat,
  create_export,
  create_link,
  like,
  repeat,
  scroll,
  tell_story,
  tell_story_of,
  times,
} from "./made_up_people";

describe("slides by the size of the file", () => {
  const cases: [string, Person, string][] = [
    ["12 videos", { views: scroll({ days: 4, per_day: 3 }) }, ""],
    ["12 videos and 12 likes", { views: scroll({ days: 4, per_day: 3 }), likes: scroll({ days: 4, per_day: 3 }) }, ""],
    [
      "3 videos after clearing the watch history",
      { views: scroll({ days: 1, per_day: 3 }), likes: scroll({ days: 300, per_day: 10 }) },
      "cover likes character",
    ],
    ["40 videos on 2 days", { views: scroll({ days: 2, per_day: 20 }) }, "cover feed age character"],
    ["40 videos on 5 days", { views: scroll({ days: 5, per_day: 8 }) }, "cover feed age hours character"],
    ["300 videos", { views: scroll({ days: 30, per_day: 10 }) }, "cover feed age hours days crowd character"],
    ["18,000 videos", { views: scroll({ days: 180, per_day: 100 }) }, "cover feed age time hours days crowd character"],
    ["all in one second", { views: scroll({ days: 1, per_day: 300, seconds: 0 }) }, "cover feed age character"],
  ];
  for (const [name, person, slides] of cases) {
    test(name, () => assert.equal(tell_story(person).slides.join(" "), slides));
  }
});

describe("each slide appears at its minimum and not below", () => {
  const everyday = scroll({ days: 30, per_day: 10 });
  const on_days = (count: number) => times(count, (index) => at(2026, 12, 3 - (index % 20), 20, 0, index));
  const comment = (with_emoji: number, without: number) => ({
    comments: on_days(with_emoji + without).map((time, index) => ({
      time,
      text: index < with_emoji ? "💀" : `${index}`,
    })),
  });
  const say = (text: string, count: number, others: number) => ({
    comments: on_days(count + others).map((time, index) => ({ time, text: index < count ? text : `${index}` })),
  });
  const search = (terms: string[]) => ({
    searches: terms.map((term, index) => ({ time: at(2026, 12, 1 + (index % 2), 12, index), term })),
  });
  const write = (messages: number, videos: number) => ({
    username: "me",
    chats: { ann: chat("ann", "me", { messages, videos }) },
  });
  const without_number = (count: number) =>
    times(count, (index) => ({ ...everyday[index]!, link: `no number ${index}` }));
  const song = create_link(at(2026, 10, 1));
  const liked_song = { time: at(2026, 11, 5, 21), link: song };
  const different_words = times(8, (index) => `word ${index}`);

  const cases: [Slide_Id, string, Person, Person][] = [
    ["feed", "20 videos", { views: everyday.slice(0, 20) }, { views: everyday.slice(0, 19) }],
    [
      "age",
      "20 videos with a date",
      { views: everyday.slice(0, 20) },
      { views: [...everyday.slice(0, 19), ...without_number(1)] },
    ],
    [
      "age",
      "a date for 8 of 10",
      { views: [...everyday.slice(100, 180), ...without_number(20)] },
      { views: [...everyday.slice(100, 179), ...without_number(21)] },
    ],
    ["comments", "an emoji in 5 comments", comment(5, 0), comment(4, 0)],
    ["comments", "emoji in 5 of 100 comments", comment(5, 95), comment(5, 96)],
    ["comments", "20 without emoji, 3 of them the same", say("same", 3, 17), say("same", 3, 16)],
    [
      "time",
      "7 days",
      { views: scroll({ days: 7, per_day: 40, seconds: 60 }) },
      { views: scroll({ days: 6, per_day: 40, seconds: 60 }) },
    ],
    [
      "time",
      "an hour in all",
      { views: scroll({ days: 12, per_day: 30, seconds: 10 }) },
      { views: scroll({ days: 11, per_day: 30, seconds: 10 }) },
    ],
    [
      "time",
      "5 minutes a day after rounding",
      { views: scroll({ days: 60, per_day: 14, seconds: 10 }) },
      { views: scroll({ days: 60, per_day: 13, seconds: 10 }) },
    ],
    [
      "searches",
      "10 searches",
      { likes: everyday, ...search(["a", "a", ...different_words]) },
      { likes: everyday, ...search(["a", "a", ...different_words.slice(1)]) },
    ],
    [
      "searches",
      "one term on 2 days",
      { likes: everyday, ...search(["a", "a", ...different_words]) },
      { likes: everyday, ...search(["a", "b", "c", ...different_words]) },
    ],
    [
      "likes",
      "20 videos and a like",
      { views: everyday.slice(0, 20), likes: like(everyday, 1) },
      { views: everyday.slice(0, 19), likes: like(everyday, 1) },
    ],
    [
      "likes",
      "no more likes than videos",
      { views: everyday.slice(0, 20), likes: like(everyday, 20) },
      { views: everyday.slice(0, 20), likes: [...like(everyday, 20), ...like(everyday, 1, 6)] },
    ],
    ["likes", "20 likes without watch history", { likes: like(everyday, 20) }, { likes: like(everyday, 19) }],
    [
      "hours",
      "20 videos on 3 days",
      { views: scroll({ days: 3, per_day: 7 }) },
      { views: scroll({ days: 2, per_day: 10 }) },
    ],
    [
      "again",
      "a liked video on 3 days",
      { views: [...everyday, ...repeat(song, [1, 5, 9])], likes: [liked_song] },
      { views: [...everyday, ...repeat(song, [1, 5, 5])], likes: [liked_song] },
    ],
    [
      "again",
      "a saved video on 3 days",
      { views: [...everyday, ...repeat(song, [1, 5, 9])], saves: [liked_song] },
      { views: [...everyday, ...repeat(song, [1, 5, 9])], saves: [at(2026, 11, 1)] },
    ],
    ["days", "28 days", { views: scroll({ days: 28, per_day: 2 }) }, { views: scroll({ days: 27, per_day: 2 }) }],
    [
      "days",
      "7 days opened",
      { views: [...scroll({ days: 6, per_day: 9 }), ...scroll({ until: [2026, 10, 1], days: 1, per_day: 9 })] },
      { views: [...scroll({ days: 5, per_day: 9 }), ...scroll({ until: [2026, 10, 1], days: 1, per_day: 9 })] },
    ],
    [
      "day",
      "5 videos on one day",
      { views: [...scroll({ days: 4, per_day: 4 }), ...scroll({ days: 1, per_day: 1, hour: 12 })] },
      { views: [...scroll({ days: 4, per_day: 3 }), ...scroll({ days: 1, per_day: 1, hour: 12 })] },
    ],
    [
      "day",
      "more than on any other",
      { views: [...scroll({ days: 4, per_day: 9 }), ...scroll({ days: 1, per_day: 1, hour: 12 })] },
      { views: scroll({ days: 4, per_day: 9 }) },
    ],
    ["crowd", "7 days opened", { views: scroll({ days: 7, per_day: 9 }) }, { views: scroll({ days: 6, per_day: 9 }) }],
    [
      "crowd",
      "a place in the study that depends little on how days count",
      { views: scroll({ days: 20, per_day: 200 }) },
      { views: [...scroll({ days: 20, per_day: 200 }), ...scroll({ until: [2026, 7, 1], days: 1, per_day: 1 })] },
    ],
    ["chats", "20 videos", write(38, 20), write(38, 19)],
    ["chats", "40 messages", write(40, 0), write(39, 0)],
  ];

  for (const [slide, minimum, enough, too_little] of cases) {
    test(`${slide}: ${minimum}`, () => {
      assert.ok(tell_story(enough).slides.includes(slide), "at the minimum");
      assert.ok(!tell_story(too_little).slides.includes(slide), "below it");
    });
  }
});

describe("a part that isn't in the file", () => {
  const song = create_link(at(2026, 10, 1));
  const views = [
    ...scroll({ days: 60, per_day: 30, seconds: 20 }),
    ...scroll({ days: 1, per_day: 5, hour: 12 }),
    ...repeat(song, [3, 4, 5, 6]),
  ];
  const kept_song = { time: at(2026, 11, 5, 21), link: song };
  const noon = (count: number) => times(count, (index) => at(2026, 12, 3 - (index % 40), 12, index % 60));
  const full: Person = {
    username: "me",
    views,
    likes: [{ time: at(2021, 3, 3), link: create_link(at(2021, 3, 1)) }, ...like(views, 600), kept_song],
    comments: [
      { time: at(2021, 3, 3), text: "old" },
      ...noon(60).map((time) => ({ time, text: "wow 💀 😭", on: "some.creator" })),
    ],
    searches: noon(400).map((time) => ({ time, term: "pasta" })),
    chats: { ann: chat("ann", "me", { messages: 400, videos: 300 }) },
    saves: [...noon(170), kept_song],
    shares: noon(190),
    posts: noon(50),
  };
  const everything = tell_story(full);

  const parts: { section: string; name: string; speaks_of: RegExp; slides: Slide_Id[] }[] = [
    {
      section: "Your Activity",
      name: "Watch History",
      speaks_of:
        /(your|my) feed|on TikTok on|came up|seconds|stands out|(your|my) busiest|on a day|\bin 10\b|hours?\b/i,
      slides: ["feed", "age", "time", "again", "hours", "days", "day", "crowd", "title"],
    },
    { section: "Your Activity", name: "Like List", speaks_of: /heart|liked/i, slides: ["likes"] },
    { section: "Your Activity", name: "Searches", speaks_of: /search/i, slides: ["searches"] },
    { section: "Your Activity", name: "Favorite Videos", speaks_of: /saved|saves/i, slides: [] },
    { section: "Your Activity", name: "Share History", speaks_of: /sent on|to friends/i, slides: [] },
    { section: "Comment", name: "Comments", speaks_of: /comments?\b|emoji/i, slides: ["comments"] },
    {
      section: "Direct Message",
      name: "Direct Messages",
      speaks_of: /\bchats?\b|inbox|bubble|from friends/i,
      slides: ["chats"],
    },
    { section: "Post", name: "Posts", speaks_of: /posted/i, slides: [] },
  ];

  test("the person these tests start from has all slides", () =>
    assert.deepEqual(everything.slides, ["cover", ...STAT_SLIDE_SOURCES.map((slide) => slide.id)]));

  for (const { section, name, speaks_of, slides } of parts) {
    for (const value of [undefined, {}]) {
      test(`${name} ${value ? "as {}" : "missing"}: nothing is said about it`, () => {
        const file = create_export(full);
        file[section]![name] = value;
        const story = tell_story_of(JSON.parse(JSON.stringify(file)));
        assert.deepEqual(
          story.slides,
          everything.slides.filter((slide) => !slides.includes(slide)),
        );
        for (const text of story.all_strings()) {
          const is_about_the_drawing = text === "One streamer is one day of likes, saves, comments and messages.";
          assert.ok(is_about_the_drawing || !speaks_of.test(text), text);
        }
      });
    }
  }
});

describe("links to TikTok", () => {
  const link = "https://www.tiktokv.com/share/video/7646179094220011210/";

  test("only https addresses of TikTok can be opened", () => {
    for (const address of [link, "https://tiktok.com/@a/video/1", "https://vm.tiktok.com/x/"]) {
      assert.equal(get_tiktok_link(address), address);
    }
    for (const address of [
      undefined,
      "",
      "N/A",
      "http://www.tiktok.com/@a",
      "javascript:alert(1)//tiktok.com",
      "https://eviltiktok.com/",
      "https://tiktok.com.evil.example/",
      "https://www.tiktok.com@evil.example/",
      "https://evil.example/?https://www.tiktok.com/",
    ]) {
      assert.equal(get_tiktok_link(address), null, String(address));
    }
  });

  test("works in browsers without URL.parse, such as Safari before 18", (context) => {
    const original = URL.parse;
    context.after(() => Object.assign(URL, { parse: original }));
    Object.assign(URL, { parse: undefined });
    assert.equal(get_tiktok_link(link), link);
    assert.equal(get_tiktok_link("N/A"), null);
  });
});
