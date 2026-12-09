import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { create_random } from "@/demo_data_generator/create_random";
import { Slide_Id } from "@/stores/slide_sources";
import { get_private_sentences, get_search_ends_sentence, get_top_chat_sentence } from "@/stores/story/slide_copy";
import {
  DAY,
  Person,
  SECOND,
  Video,
  at,
  chat,
  create_export,
  create_link,
  invent_person,
  like,
  repeat,
  scroll,
  tell_story,
  tell_story_of,
  tidy,
  times,
  with_locale,
} from "./made_up_people";

const before_holiday = scroll({ until: [2026, 8, 9], days: 64, per_day: 60, seconds: 10 });
const after_holiday = scroll({ days: 113, per_day: 60, seconds: 10 });
const long_night = times(100, (index) => {
  const time = at(2026, 10, 3, 23, 40, index * 20);
  return { time, link: create_link(time - 5 * DAY) };
});
const classic = { time: at(2026, 8, 1, 12), link: create_link(at(2018, 10, 5, 12)) };
const after_classic = { time: at(2026, 8, 1, 12, 0, 40), link: create_link(at(2026, 7, 27)) };
const song = repeat(create_link(at(2026, 10, 28)), [2, 8, 9, 9, 30], 12);

/** Half a year of evenings, three days without TikTok, one long Saturday night, and a bit of everything else. */
const mia: Person = {
  username: "mia.k",
  views: [...before_holiday, ...after_holiday, ...long_night, classic, after_classic, ...song],
  likes: [
    { time: at(2021, 3, 3, 12), link: create_link(at(2021, 3, 1)) },
    ...like(before_holiday, 714),
    ...like(song, 1, 20),
  ],
  comments: [
    { time: at(2021, 5, 16, 12), text: "first time commenting" },
    ...times(80, (index) => ({
      time: at(2026, 7, 1 + index, 20, 1),
      text: index < 24 ? "me 💀💀" : index < 36 ? "😭" : "nice",
      on: index < 5 ? "pasta.and.more" : undefined,
    })),
  ],
  searches: times(40, (index) => ({
    time: at(2026, 9, 1 + (index % 20), 19, index),
    term: index % 20 < 9 ? "easy pasta" : `plan ${index}`,
  })),
  chats: { tom_w: chat("tom_w", "mia.k", { messages: 120, videos: 61 }) },
  saves: times(60, (index) => at(2026, 7, 1 + index, 12)),
};

describe("details that only some people have", () => {
  const videos = scroll({ days: 120, per_day: 10 });
  const at_night = (day: number, hour: number, minute = 0) => ({ time: at(2026, 11, day, hour, minute), link: "" });

  test("nights past midnight", () => {
    const say = (...nights: Video[]) =>
      with_locale("en-US", () => tell_story({ views: [...videos, ...nights] }).say("hours"));
    assert.match(say(at_night(3, 23, 40)), /The latest night, November 3, went on until 11:40 PM\.$/);
    assert.match(
      say(at_night(3, 24, 40), at_night(5, 26)),
      /2 nights went on past midnight, the latest until 2:00 AM on November 5\.$/,
    );
    assert.match(say(at_night(3, 24, 40), at_night(5, 28, 45)), /2 nights went on past midnight\.$/);
  });

  test("a month with far fewer videos than the top one", () => {
    const august = scroll({ until: [2026, 8, 31], days: 31, per_day: 20 });
    const say = (per_day: number) =>
      tell_story({
        views: [
          ...august,
          ...scroll({ until: [2026, 9, 30], days: 30, per_day }),
          ...scroll({ until: [2026, 11, 30], days: 61, per_day: 18 }),
        ],
      }).say("days");
    assert.match(say(10), /August was your month, with 620 videos\. September had the fewest, 300\./);
    assert.match(say(0), /August was your month, with 620 videos\. September had none\./);
    assert.doesNotMatch(say(16), /September/);
  });

  test("a day on which somebody sent many videos", () => {
    const earlier = chat("ann", "me", { messages: 8, videos: 8, from: at(2026, 11, 20, 18) });
    const chats = { ann: [...earlier, ...chat("ann", "me", { messages: 40, videos: 40 })] };
    assert.match(
      tell_story({ username: "me", views: videos, chats }).say("chats"),
      /You sent 20 on December 1 alone\.$/,
    );
  });

  test("videos sent to people outside TikTok, and the most frequent way", () => {
    const say = (...ways: string[]) => {
      const shares = ways.map((by, index) => ({ time: at(2026, 12, 1, 12, index), by }));
      const chats = { ann: chat("ann", "me", { messages: 60 }) };
      return tell_story({ username: "me", views: videos, chats, shares }).say("chats");
    };
    const on_whatsapp = times(12, () => "whatsapp");
    assert.match(say(...on_whatsapp, "copy", "more"), / You sent 13 videos outside TikTok, 12 on WhatsApp\.$/);
    assert.match(say(...on_whatsapp), / You sent 12 videos outside TikTok on WhatsApp\.$/);
    assert.match(say(...times(8, () => "copy"), "sms", "email"), / 10 videos outside TikTok, 8 by link\.$/);
    assert.match(say(...times(10, () => "imessage")), / 10 videos outside TikTok by text message\.$/);
    assert.doesNotMatch(say(...times(9, () => "whatsapp")), /outside/);
  });

  test("searches that came back equally often", () => {
    const searches = times(12, (index) => ({
      time: at(2026, 11, 1 + Math.floor(index / 2), 12),
      term: index % 2 ? "a" : "b",
    }));
    assert.match(
      tell_story({ views: videos, searches }).say("searches"),
      /Some searches came back on 6 different days\.$/,
    );
  });
});

describe("what the slides say", () => {
  const story = tell_story(mia);
  const expected: [Slide_Id, string, string][] = [
    ["cover", "@mia.k You, on TikTok Jun 7 to Dec 3, 2026", "Me, on TikTok Jun 7 to Dec 3, 2026"],
    [
      "feed",
      "Since June 7 10,727 videos came up in your feed. Stacked up, one phone screen each, they're as tall as 4.6 Eiffel Towers. Half of them were gone within 10 seconds.",
      "Since June 7 10,727 videos came up in my feed. Stacked up, one phone screen each, they're as tall as 4.6 Eiffel Towers.",
    ],
    [
      "age",
      "A typical video in your feed was 5 days old when it reached you. The oldest one you stayed on is a fossil from October 5, 2018.",
      "A typical video in my feed was 5 days old when it reached me. The oldest one I stayed on is a fossil from 2018.",
    ],
    [
      "time",
      "On a day with TikTok, about 10 min went to videos. That's about 30 hours in all. The longest sitting was 33 min, on October 3.",
      "On a day with TikTok, about 10 min went to videos. That's about 30 hours in all.",
    ],
    [
      "hours",
      "Your TikTok hours Evenings 99 of every 100 videos came up between 5 PM and 11 PM. The busiest hour was 8 PM to 9 PM. The latest night, October 3, went on until 12:13 AM.",
      "My TikTok hours Evenings 99 of every 100 videos came up between 5 PM and 11 PM. Prime time, then.",
    ],
    [
      "days",
      "You were on TikTok on 177 of 180 days. Your longest run was 113 in a row, until December 3. October was your month, with 1,960 videos.",
      "I was on TikTok on 177 of 180 days. October was my month.",
    ],
    [
      "day",
      "Your busiest day Saturday, Oct 3 160 videos came up, the first at 8:00 PM, the last at 12:13 AM that night. Remember what was on?",
      "My busiest day Saturday, Oct 3 160 videos came up.",
    ],
    [
      "likes",
      "You liked 1 in 15 videos. Picky, but fair. A typical heart came after 5 seconds. Your oldest heart is from March 3, 2021.",
      "I liked 1 in 15 videos. Picky, but fair. A typical heart came after 5 seconds.",
    ],
    [
      "again",
      "One video you liked came up on 4 days The first was November 2, the latest November 30. Some videos never get old.",
      "One video I liked came up on 4 days Some videos never get old.",
    ],
    [
      "comments",
      "Your most used emoji, 💀, is in 24 comments out of 80 since June 7. 😭 came second, in 12.",
      "My most used emoji, 💀, is in 24 comments out of 80 since June 7.",
    ],
    [
      "searches",
      "You searched TikTok 40 times since June 7. One search came back on 9 different days. It must be important.",
      "I searched TikTok 40 times No, you can't see for what.",
    ],
    [
      "chats",
      "In your chats 61 videos went around since June 7: 31 to you, 30 from you. Each one a “you have to see this”.",
      "In my chats 61 videos went around. Each one a “you have to see this”.",
    ],
    [
      "crowd",
      "On a day with TikTok 61 videos came up in your feed on average. A quarter of 347 people in a 2022 study had fewer, half had more.",
      "On a day with TikTok 61 videos came up in my feed on average. A quarter of 347 people in a 2022 study had fewer, half had more.",
    ],
    [
      "character",
      "Your scroll animal Parrot You left a comment for every 130 videos. You talk back to the screen.",
      "My scroll animal Parrot I left a comment for every 130 videos. I talk back to the screen.",
    ],
    [
      "title",
      "Your TikTok personality Straight Talker Known for many comments above all.",
      "My TikTok personality Straight Talker Known for many comments above all.",
    ],
  ];

  test("in both voices", () => {
    assert.deepEqual(
      story.slides,
      expected.map(([id]) => id),
    );
    with_locale("en-US", () => {
      for (const [id, you, me] of expected) {
        assert.equal(story.say(id, "you"), you);
        assert.equal(story.say(id, "me"), me);
      }
    });
  });

  test("with the visitor's clock", () => {
    with_locale("en-GB", () => {
      assert.match(story.say("hours"), /between 17:00 and 23:00\./);
      assert.match(story.say("day"), /the first at 20:00, the last at 00:13 that night\./);
      assert.deepEqual(story.copy("hours").labels, ["05:00", "11:00", "17:00", "23:00"]);
    });
    with_locale("en-US", () => {
      assert.deepEqual(story.copy("hours").labels?.map(tidy), ["5 AM", "11 AM", "5 PM", "11 PM"]);
    });
  });

  test("after a guess, on screen only", () => {
    assert.match(story.say("time", "you", 20), /went to videos\. That's about 30 hours in all\. You said 20 min\./);
    assert.match(story.say("time", "you", 10), /went to videos\. Just what you said\. That's about 30 hours/);
    for (const guess of [20, 10, "shown"] as const) {
      assert.equal(story.say("time", "me", guess), story.say("time", "me"));
      assert.equal(story.copy("time", "me", guess).read_aloud, story.copy("time", "me").read_aloud);
    }
    assert.match(tidy(story.copy("time", "you", 20).read_aloud), /^You said 20 min\. On a day with TikTok/);
    assert.match(tidy(story.copy("time", "you", 10).read_aloud), /^Just what you said\. On a day with TikTok/);
    assert.equal(story.say("time", "you", "shown"), story.say("time"));

    assert.match(
      story.say("likes", "you", 30),
      /1 in 15 videos\. Picky, but fair\. You said 1 in 30\. A typical heart/,
    );
    assert.match(
      story.say("likes", "you", 15),
      /1 in 15 videos\. Just what you said\. Picky, but fair\. A typical heart/,
    );
    assert.match(tidy(story.copy("likes", "you", 30).read_aloud), /^You said 1 in 30\. You liked 1 in 15 videos\./);
    assert.equal(story.say("likes", "me", 30), story.say("likes", "me"));
  });

  test("notes say what one piece of the drawing is", () => {
    const note = tidy(story.copy("cover").note ?? "");
    assert.equal(note, "One streamer is one week. Red was your busiest, from September 28.");
    assert.equal(story.copy("cover", "me").note, "One streamer is one week. Red was my busiest.");
    assert.equal(story.copy("feed").note, "One block is 500\u00A0videos.");
    assert.equal(story.copy("chats").note, undefined);
    assert.equal(story.copy("character").note, "One ray is one week, red the busiest.");
    assert.equal(
      tell_story({ views: scroll({ days: 1, per_day: 20 }) }).copy("cover").note,
      "One streamer is one day.",
    );
  });

  test("the top chat is only named when asked", () => {
    assert.deepEqual(get_top_chat_sentence(story.stats), {
      before: "Your top chat: ",
      words: "tom_w",
      after: ", 120 messages.",
    });
    assert.ok(!story.say("chats").includes("tom_w"));
  });
});

describe("what they say to others", () => {
  test("without watch history", () => {
    const story = tell_story({ likes: scroll({ days: 200, per_day: 2 }) });
    assert.match(story.say("cover"), /^You, on TikTok May 18 to Dec 3, 2026 This one goes without your watch history/);
    assert.equal(story.say("cover", "me"), "Me, on TikTok May 18 to Dec 3, 2026");
    assert.equal(story.copy("cover").note, "One streamer is one week of likes, saves, comments and messages.");
    assert.equal(story.say("likes"), "You gave out 400 hearts since May 18.");
    assert.equal(story.copy("likes").note, "One tile is 20\u00A0hearts.");
  });

  test("with few videos, every window is one of them", () => {
    const story = tell_story({ views: scroll({ days: 5, per_day: 8, hour: 7 }) });
    assert.match(story.say("cover"), /This file has 40 videos on 5 days, so this is a short one\.$/);
    assert.match(story.say("hours", "me"), /^My TikTok hours Mornings All videos came up between /);
    const one_at_noon = { time: at(2026, 12, 1, 12), link: "" };
    const others = scroll({ days: 50, per_day: 8, hour: 7 });
    assert.match(tell_story({ views: [...others, one_at_noon] }).say("hours"), /Mornings Nearly all videos came up/);
    assert.equal(story.copy("hours").note, "One window is one video.");
  });

  test("with videos at all hours", () => {
    const views = [1, 7, 13, 19].flatMap((hour) => scroll({ days: 10, per_day: 10, hour }));
    assert.equal(
      tell_story({ views }).say("hours", "me"),
      "My TikTok hours All day long No part of the day stands out. The sun never sets on this feed.",
    );
  });

  test("dates from an earlier year than the last have their year", () => {
    const views = [...scroll({ days: 365, per_day: 1 }), ...scroll({ until: [2025, 12, 26], days: 1, per_day: 24 })];
    const story = tell_story({ views });
    assert.match(story.say("cover"), /Dec 4, 2025 to Dec 3, 2026/);
    assert.match(story.say("feed"), /^Since December 4, 2025 389 videos/);
    assert.match(story.say("day"), /^Your busiest day Friday, Dec 26, 2025 25 videos/);
  });

  test("who opened TikTok every day, or never two days in a row", () => {
    assert.match(
      tell_story({ views: scroll({ days: 30, per_day: 1 }) }).say("days"),
      /^You were on TikTok on 30 of 30 days\. Not one missed\.$/,
    );
    const every_other_day = scroll({ days: 31, per_day: 1 }).filter((_, index) => index % 2 === 0);
    assert.equal(tell_story({ views: every_other_day }).say("days"), "You were on TikTok on 16 of 31 days.");
  });

  test("a video that was saved but not liked", () => {
    const { say } = tell_story({ views: song, saves: [song[0]!] });
    assert.match(say("again", "you"), /^One video you saved came up on 4 days/);
    assert.match(say("again", "me"), /^One video I saved came up on 4 days/);
  });

  test("what somebody wrote, only for people who ask, and never a comment that tags a friend", () => {
    const comments = times(30, (index) => ({ time: at(2026, 12, 1, 12, index), text: index < 20 ? "wow 💀" : "😭" }));
    const before = [
      { time: at(2021, 5, 15, 12), text: "@Zoë Smith look" },
      { time: at(2021, 5, 16, 12), text: "hello" },
    ];
    const { say, uncover } = tell_story({ views: scroll(), comments: [...before, ...comments] });
    assert.equal(
      say("comments"),
      "Your most used emoji, 💀, is in 20 comments out of 30 since November 4. 😭 came second, in 10.",
    );
    assert.deepEqual(uncover("comments"), [
      "Your oldest comment, from May 16, 2021: “hello”",
      "You wrote “wow 💀” 20 times.",
    ]);
  });

  test("large counts of comments have a separator like all others", () => {
    const comments = times(1200, (index) => ({ time: at(2026, 11, 20, 12, 0, index), text: "wow 💀", on: "some.one" }));
    assert.deepEqual(tell_story({ comments }).uncover("comments"), [
      "You commented on @some.one the most, 1,200 times.",
      "You wrote “wow 💀” 1,200 times.",
    ]);
  });

  test("a name or a quote can be set apart from the sentence around it", () => {
    const comments = times(30, (index) => ({ time: at(2026, 12, 1, 12, index), text: "wow 💀", on: "some.one" }));
    const sentences = get_private_sentences("comments", tell_story({ views: scroll(), comments }).stats);
    assert.deepEqual(
      sentences.map(({ words }) => words),
      ["@some.one", "wow 💀"],
    );
  });

  test("the first and latest search, only for people who ask", () => {
    const { stats, slide_strings } = tell_story(mia);
    assert.equal(get_search_ends_sentence(stats), "The first in this time was “easy pasta”, the latest “plan 39”.");
    assert.ok(!slide_strings("you").some((text) => text.includes("pasta”")));
    const searches = times(10, (index) => ({ time: at(2026, 11, 1 + index, 12), term: "pasta" }));
    assert.equal(get_search_ends_sentence(tell_story({ views: scroll(), searches }).stats), null);
  });

  test("only a video from over two years ago is a fossil", () => {
    const get_below = (uploaded_at: number) => {
      const views = [
        ...scroll({ days: 5, per_day: 8 }),
        { time: at(2026, 12, 3, 20, 1, 4), link: create_link(uploaded_at) },
      ];
      const next = { time: at(2026, 12, 3, 20, 1, 34), link: "" };
      return tidy(tell_story({ views: [...views, next] }).copy("age").below?.[0] ?? "");
    };
    assert.equal(get_below(at(2025, 3, 1)), "The oldest one you stayed on is from March 1, 2025.");
    assert.equal(get_below(at(2024, 3, 1)), "The oldest one you stayed on is a fossil from March 1, 2024.");
  });

  test("chats: one side sent most, or hardly any videos", () => {
    const only_received = chat("ann", "me", { messages: 60 }).map((message) =>
      message.from === "ann" ? { ...message, content: create_link(at(2026, 1, 1)) } : message,
    );
    assert.match(
      tell_story({ username: "me", chats: { ann: only_received } }).say("chats"),
      /^In your chats 30 videos went around since December 1, in 1 chat\. Each one/,
    );
    assert.equal(
      tell_story({ username: "me", chats: { ann: chat("ann", "me", { messages: 60, videos: 19 }) } }).say("chats"),
      "In your chats 60 messages went around since December 1, in 1 chat.",
    );
  });

  test("a browser that can't tell emoji apart counts the comments", (context) => {
    const original = Intl.Segmenter;
    context.after(() => Object.assign(Intl, { Segmenter: original }));
    Object.assign(Intl, { Segmenter: undefined });
    const { say, stats } = tell_story(mia);
    assert.deepEqual(stats.comments?.emoji, []);
    assert.equal(say("comments"), "You left 80 comments since June 7. One for every 130 videos.");
    assert.equal(say("comments", "me"), "I left 80 comments since June 7. One for every 130 videos.");
  });

  test("someone who hardly uses emoji, with and without a watch history", () => {
    const comments = times(20, (index) => ({
      time: at(2026, 11, 1 + index, 12),
      text: index % 5 ? `no ${index}` : "ok then",
    }));
    const with_watch_history = tell_story({ views: scroll({ days: 60, per_day: 10 }), comments });
    assert.equal(with_watch_history.say("comments"), "You left 20 comments since October 5. One for every 30 videos.");
    assert.deepEqual(with_watch_history.uncover("comments"), ["You wrote “ok then” 4 times."]);
    const { stats, say } = tell_story({ comments });
    assert.match(say("comments"), /^You left 20 comments since November 1\./);
    assert.deepEqual(stats.comments?.latest_lengths, [7, 5, 5, 5, 5, 7, 5, 5, 5, 5]);
  });

  test("a long comment is cut", () => {
    const say_oldest = (text: string) =>
      tell_story({
        views: scroll(),
        comments: [{ time: at(2021, 5, 16, 12), text }, ...times(5, () => ({ time: at(2026, 12, 1), text: "💀" }))],
      }).uncover("comments")[0];
    assert.equal(say_oldest("a".repeat(60)), `Your oldest comment, from May 16, 2021: “${"a".repeat(60)}”`);
    assert.equal(say_oldest("a".repeat(61)), `Your oldest comment, from May 16, 2021: “${"a".repeat(60)}…”`);
  });

  test("a long comment isn't cut inside an emoji", () => {
    const text = `${"a".repeat(59)}👨‍👩‍👧 and more`;
    const comments = [{ time: at(2021, 5, 16), text }, ...times(5, () => ({ time: at(2026, 12, 1), text: "💀" }))];
    const below = tell_story({ views: scroll(), comments }).uncover("comments")[0];
    assert.match(below ?? "", /a(👨‍👩‍👧)?…”$/u);
  });
});

describe("sentences are true", () => {
  test("the oldest video in the read-aloud sentence is one the person stayed on, not the oldest of all", () => {
    const old_videos = scroll({ days: 10, per_day: 30, seconds: 3, age: 1400 * DAY });
    const last = old_videos.at(-1)!.time;
    const new_one = { time: last + 3 * SECOND, link: create_link(last - DAY) };
    const next = { time: last + 33 * SECOND, link: create_link(last - 1400 * DAY) };
    const { read_aloud } = tell_story({ views: [...old_videos, new_one, next] }).copy("age");
    assert.match(tidy(read_aloud), /4 years old/);
    assert.doesNotMatch(tidy(read_aloud), /oldest one is from December 2, 2026\./);
  });

  test("videos went around only in the chats that have videos", () => {
    const with_videos = chat("ann", "me", { messages: 60 }).map((message) =>
      message.from === "ann" ? { ...message, content: create_link(at(2026, 1, 1)) } : message,
    );
    const chats = { ann: with_videos, bob: chat("bob", "me", { messages: 20 }) };
    assert.match(
      tell_story({ username: "me", chats }).say("chats"),
      /30 videos went around since December 1, in 1 chat\./,
    );
  });

  test("the busiest week on the cover has videos", () => {
    const weekend_in_june = scroll({ until: [2026, 6, 14], days: 2, per_day: 20 });
    const tuesday_in_september = scroll({ until: [2026, 9, 15], days: 1, per_day: 3 });
    const { stats, copy } = tell_story({ views: [...weekend_in_june, ...tuesday_in_september] });
    const busiest = stats.buckets.busiest === null ? undefined : stats.buckets.items[stats.buckets.busiest];
    assert.ok(
      (busiest && busiest.count > 0) || !copy("cover").note?.includes("busiest"),
      `${copy("cover").note} That week has ${busiest?.count} videos.`,
    );
  });

  test("the busiest week on the cover isn't one with fewer videos than a weekend at the start or end", () => {
    const weekend_in_june = scroll({ until: [2026, 6, 14], days: 2, per_day: 20 });
    const once_in_july = scroll({ until: [2026, 7, 8], days: 1, per_day: 1 });
    const tuesday_in_september = scroll({ until: [2026, 9, 15], days: 1, per_day: 3 });
    const { copy, say } = tell_story({ views: [...weekend_in_june, ...once_in_july, ...tuesday_in_september] });
    assert.match(say("day"), /^Your busiest day Sunday, Jun 14 20 videos/);
    assert.doesNotMatch(tidy(copy("cover").note ?? ""), /Red was your busiest, from July 6\./);
  });

  test("a month isn't anyone's month just because it is the only whole one", () => {
    assert.doesNotMatch(tell_story({ views: scroll({ days: 40, per_day: 5 }) }).say("days"), /was your month/);
  });

  test("a month the period has twice comes with its year", () => {
    const december = scroll({ until: [2025, 12, 20], days: 10, per_day: 50 });
    const { say } = tell_story({ views: [...december, ...scroll({ days: 365, per_day: 1 })] });
    assert.match(say("days"), /December 2025 was your month/);
  });

  test("a watch history in a format the app can't read is still in the file", () => {
    const file = create_export({ likes: scroll() });
    file["Your Activity"]!["Watch History"] = { VideoList: [{ When: "2026-12-01", What: "a video" }] };
    assert.doesNotMatch(tell_story_of(file).say("cover"), /isn't in this file/);
  });

  test("the first and the last video of a day don't come up at the same time", () => {
    const { say } = tell_story({ views: scroll({ days: 4, per_day: 5, seconds: 5 }) });
    with_locale("en-US", () => assert.doesNotMatch(say("day"), /the first at (.+), the last at \1\./));
  });
});

describe("wording for anyone", () => {
  const ODD =
    /undefined|null|NaN|Infinity|\s\s|\.\.|^$|(^|[^\d,.])(0 |1 (video|day|time|hour|second|week|month|year|comment|heart|message|chat|other)s)/;
  const WATCHED = /\b(your|my) videos\b|\bwatched\b/i;
  const YOU_ON_IMAGES = ["No, you can't see for what.", "Each one a “you have to see this”."];

  test("has no gaps, wrong plurals or wrong voice, with either clock", () => {
    const random = create_random(7);
    const people = [mia, ...times(120, () => invent_person(random))];
    let told = 0;
    for (const person of people) {
      const story = tell_story(person);
      if (story.slides.length > 0) told += 1;
      for (const locale of ["en-US", "en-GB"] as const) {
        with_locale(locale, () => {
          for (const text of story.all_strings()) {
            assert.doesNotMatch(text, ODD);
            assert.doesNotMatch(text, WATCHED);
          }
          for (const text of [...story.slide_strings("me"), ...story.card_strings("with_totals")]) {
            assert.ok(YOU_ON_IMAGES.includes(text) || !/\byou(r|rs|'re)?\b/i.test(text), text);
          }
          for (const text of story.slide_strings("you")) {
            assert.ok(/^Show (my|what I) /.test(text) || !/\b(I|I'm|me|my|mine)\b/.test(text), text);
          }
        });
      }
    }
    assert.ok(told > 80, `only ${told} people had a story`);
  });
});

test("read-aloud sentences have 6 to 28 words, so they end before the slide does", () => {
  const { slides, copy } = tell_story(mia);
  for (const id of slides) {
    const { read_aloud } = copy(id);
    const words = read_aloud.split(/\s+/).length;
    assert.ok(words >= 6 && words <= 28, `${words} words: ${read_aloud}`);
  }
});
