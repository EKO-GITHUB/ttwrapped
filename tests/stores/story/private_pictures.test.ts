import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { STAT_SLIDE_SOURCES } from "@/stores/slide_sources";
import { get_default_card_facts } from "@/stores/story/card_facts";
import { Person, at, chat, create_link, like, repeat, scroll, tell_story, times } from "./made_up_people";

const song = create_link(at(2026, 10, 1));
const views = [
  ...scroll({ days: 180, per_day: 37, seconds: 11 }),
  ...scroll({ days: 1, per_day: 8, hour: 12 }),
  ...repeat(song, [3, 4, 5, 6, 7]),
];
const noon = (count: number) => times(count, (index) => at(2026, 12, 3 - (index % 90), 12, index % 60));

/** Every name, word and total of this person can be told apart from everything else on a picture. */
const zoe: Person = {
  username: "zoe.private",
  views,
  likes: [
    { time: at(2019, 3, 3), link: create_link(at(2019, 3, 1)) },
    ...like(views, 430),
    { time: at(2026, 11, 7, 21), link: song },
  ],
  comments: [
    { time: at(2019, 4, 5), text: "secretcomment from long ago" },
    ...noon(263).map((time, index) => ({
      time,
      text: index % 2 ? "secretcomment 💀" : "😭",
      on: index % 3 ? "secret.creator" : undefined,
    })),
  ],
  searches: noon(347).map((time, index) => ({ time, term: `secretsearch${index % 7}` })),
  chats: {
    "friend.one": chat("friend.one", "zoe.private", { messages: 811, videos: 613 }),
    "friend.two": chat("friend.two", "zoe.private", { messages: 59, videos: 21 }),
  },
  saves: noon(229),
  shares: noon(193),
  posts: noon(5),
};

const PRIVATE = /zoe|friend\.(?:one|two)|secret(?:comment|search|\.creator)|2019/i;

describe("pictures people share", () => {
  const story = tell_story(zoe);
  const strings = [
    ...story.slide_strings("me"),
    ...story.card_strings("with_totals"),
    ...story.card_strings("without_totals"),
  ];

  test("this person has every slide, so every string is checked", () => {
    assert.equal(story.slides.length, STAT_SLIDE_SOURCES.length + 1);
  });

  test("have no username, friend, creator, search or comment", () => {
    for (const text of strings) assert.doesNotMatch(text, PRIVATE);
  });

  test("have no buttons or links", () => {
    for (const id of story.slides) assert.equal(story.copy(id, "me").actions, undefined);
  });

  test("the screen has the username, but no creator, comment, friend or search until asked", () => {
    const on_screen = story.slide_strings("you");
    assert.ok(on_screen.includes("@zoe.private"));
    for (const text of on_screen) assert.doesNotMatch(text, /friend\.|secretsearch|secretcomment|secret\.creator/);
    assert.match(story.uncover("comments").join(" "), /@secret\.creator.*secretcomment from long ago/);
    assert.match(story.uncover("searches").join(" "), /secretsearch/);
    assert.match(story.uncover("chats").join(" "), /friend\./);
  });
});

describe("cards", () => {
  const { stats, slides, card_strings } = tell_story(zoe);

  test("with totals: the first three totals, then one fact without", () => {
    assert.deepEqual(get_default_card_facts("with_totals", stats, slides), ["videos", "hours", "day", "emoji"]);
    const text = card_strings("with_totals").join("\n");
    assert.match(text, /Videos in my feed: 6,673\./);
    assert.match(text, /On TikTok, estimated: about 20 hours\./);
  });

  test("without totals: no amount, date or time of day, whatever is switched on", () => {
    assert.deepEqual(get_default_card_facts("without_totals", stats, slides), ["emoji", "ratio", "age", "pace"]);
    const period = "Jun 7 to Dec 3, 2026";
    for (const text of card_strings("without_totals")) {
      const without_period = text.replace(period, "");
      assert.doesNotMatch(without_period, /6,?673|\b(431|263|347|870|634|229|193|180)\b/, text);
      assert.doesNotMatch(without_period, /hours?\b|min\b|evenings|busiest|\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun),/i, text);
    }
  });

  test("without watch history: hearts, chats and searches", () => {
    const other = tell_story({ ...zoe, views: undefined });
    const facts = get_default_card_facts("with_totals", other.stats, other.slides);
    assert.deepEqual(facts, ["hearts", "chats", "searches", "emoji"]);
    assert.deepEqual(get_default_card_facts("without_totals", other.stats, other.slides), ["emoji"]);
  });

  test("a fact needs its slide", () => {
    const one_more = scroll({ days: 1, per_day: 1, hour: 12 });
    const small = tell_story({ views: [...scroll({ days: 5, per_day: 8 }), ...one_more], saves: noon(9) });
    assert.deepEqual(get_default_card_facts("with_totals", small.stats, small.slides), ["videos", "day", "age"]);
  });

  const get_emoji_on_card = (...texts: string[]) => {
    const comments = texts.map((text, index) => ({ time: at(2026, 12, 1, 12, index % 60), text }));
    return tell_story({ comments }).card_strings("without_totals")[2];
  };

  test("flags and religious symbols stay off", () => {
    for (const glyph of ["🇩🇪", "🏳️‍🌈", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "✝️", "☪️", "🕎", "🕉️"]) {
      const texts = times(20, (index) => (index < 12 ? glyph : "💀"));
      assert.equal(get_emoji_on_card(...texts), "💀", glyph);
      assert.notEqual(get_emoji_on_card(...times(20, () => glyph)), glyph);
    }
  });

  test("an emoji used once is not one the person uses a lot", () => {
    assert.notEqual(get_emoji_on_card(...times(20, () => "🇩🇪"), "💀"), "💀");
  });
});
