import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { create_random } from "@/demo_data_generator/create_random";
import { CHARACTERS, Character_Id, get_character_copy } from "@/stores/story/characters";
import {
  DAY,
  HOUR,
  Person,
  at,
  chat,
  create_link,
  like,
  scroll,
  tell_story,
  tidy,
  times,
  with_locale,
} from "./made_up_people";

/** 300 videos on 30 evenings, 8 seconds and 5 days old each: nothing about them stands out. */
const plain = scroll({ days: 30, per_day: 10 });
const moments = (count: number) => times(count, (index) => at(2026, 12, 3 - (index % 30), 19, 0, index));
const comment = (count: number) => moments(count).map((time) => ({ time, text: "ok" }));
const search = (count: number) => moments(count).map((time, index) => ({ time, term: `word ${index}` }));
const receive = (videos: number) => ({
  ann: chat("ann", "me", { messages: 2 * videos }).map((message) =>
    message.from === "ann" ? { ...message, content: create_link(at(2026, 1, 1)) } : message,
  ),
});
const with_ages = (count: number, age: number) =>
  plain.map(({ time, link }, index) => ({ time, link: index < count ? create_link(time - age) : link }));
/** 50 days with videos in the morning, afternoon, evening and at night. */
const by_parts = (...parts: number[]) =>
  parts.flatMap((per_day, part) => scroll({ days: 50, per_day, hour: 6 + 6 * part }));
const opened_on = (days: number, of: number) => [
  ...scroll({ days: days - 1, per_day: 2 }),
  ...scroll({ until: [2026, 12, 4 - of], days: 1, per_day: 2 }),
];

describe("each character", () => {
  const cases: { id: Character_Id; fits: Person; just_misses: Person; you: string; me: string }[] = [
    {
      id: "koala",
      fits: { views: plain, likes: like(plain, 30) },
      just_misses: { views: plain, likes: like(plain, 29) },
      you: "You liked 1 in 10 videos.",
      me: "I liked 1 in 10 videos.",
    },
    {
      id: "cat",
      fits: { views: plain, likes: like(plain, 9) },
      just_misses: { views: plain, likes: like(plain, 10) },
      you: "You liked 1 in 33 videos.",
      me: "I liked 1 in 33 videos.",
    },
    {
      id: "cheetah",
      fits: { views: scroll({ seconds: 5 }) },
      just_misses: { views: scroll({ seconds: 6 }) },
      you: "You swiped past half your feed within 5 seconds.",
      me: "I swiped past half my feed within 5 seconds.",
    },
    {
      id: "elephant",
      fits: { views: scroll({ seconds: 13 }) },
      just_misses: { views: scroll({ seconds: 12 }) },
      you: "Half your feed got 13 seconds or more.",
      me: "Half my feed got 13 seconds or more.",
    },
    {
      id: "hedgehog",
      fits: { views: by_parts(24, 23, 23, 30) },
      just_misses: { views: by_parts(24, 24, 23, 29) },
      you: "30 of every 100 videos came up between 11 PM and 5 AM.",
      me: "30 of every 100 videos came up between 11 PM and 5 AM.",
    },
    {
      id: "rooster",
      fits: { views: by_parts(30, 24, 23, 23) },
      just_misses: { views: by_parts(29, 24, 24, 23) },
      you: "30 of every 100 videos came up between 5 AM and 11 AM.",
      me: "30 of every 100 videos came up between 5 AM and 11 AM.",
    },
    {
      id: "dolphin",
      fits: { views: opened_on(50, 90) },
      just_misses: { views: opened_on(51, 90) },
      you: "You opened TikTok on 50 of 90 days.",
      me: "I opened TikTok on 50 of 90 days.",
    },
    {
      id: "parrot",
      fits: { views: plain, comments: comment(10) },
      just_misses: { views: plain, comments: comment(9) },
      you: "You left a comment for every 30 videos.",
      me: "I left a comment for every 30 videos.",
    },
    {
      id: "rabbit",
      fits: { views: scroll({ days: 50, per_day: 30 }), comments: comment(3) },
      just_misses: { views: scroll({ days: 50, per_day: 29 }), comments: comment(3) },
      you: "You left a comment for every 500 videos.",
      me: "I left a comment for every 500 videos.",
    },
    {
      id: "pigeon",
      fits: { views: plain, shares: moments(10) },
      just_misses: { views: plain, shares: moments(9) },
      you: "You sent on 1 in 30 videos.",
      me: "I sent on 1 in 30 videos.",
    },
    {
      id: "octopus",
      fits: { username: "me", views: plain, chats: receive(236) },
      just_misses: { username: "me", views: plain, chats: receive(235) },
      you: "236 videos landed in your inbox.",
      me: "236 videos landed in my inbox.",
    },
    {
      id: "squirrel",
      fits: { views: plain, saves: moments(10) },
      just_misses: { views: plain, saves: moments(9) },
      you: "You saved 10 videos for later.",
      me: "I saved 10 videos for later.",
    },
    {
      id: "penguin",
      fits: { views: with_ages(75, 5 * HOUR) },
      just_misses: { views: with_ages(74, 5 * HOUR) },
      you: "25 of every 100 videos were less than a day old.",
      me: "25 of every 100 videos were less than a day old.",
    },
    {
      id: "dinosaur",
      fits: { views: with_ages(18, 400 * DAY) },
      just_misses: { views: with_ages(17, 400 * DAY) },
      you: "6 of every 100 videos were over a year old.",
      me: "6 of every 100 videos were over a year old.",
    },
    {
      id: "raccoon",
      fits: { views: plain, searches: search(540) },
      just_misses: { views: plain, searches: search(539) },
      you: "You searched 540 times.",
      me: "I searched 540 times.",
    },
    {
      id: "bee",
      fits: { views: plain, posts: moments(4) },
      just_misses: { views: plain, posts: moments(3) },
      you: "You posted 4 times since November 4.",
      me: "I posted 4 times since November 4.",
    },
  ];

  for (const { id, fits, just_misses, you, me } of cases) {
    test(id, () => {
      const { characters, stats } = tell_story(fits);
      assert.ok(characters.includes(id), `got ${characters}`);
      assert.ok(!tell_story(just_misses).characters.includes(id), "just misses it");
      with_locale("en-US", () => {
        assert.equal(tidy(get_character_copy(id, stats, "you").fact), you);
        assert.equal(tidy(get_character_copy(id, stats, "me").fact), me);
      });
    });
  }

  test("every one is tested, apart from the neutral ones", () => {
    const tested = cases.map(({ id }) => id);
    assert.deepEqual(Object.keys(CHARACTERS).sort(), [...tested, "bear", "hummingbird"].sort());
  });
});

describe("the choice", () => {
  test("posting counts by how often, so a few posts in half a year don't stand out", () => {
    const views = scroll({ days: 180, per_day: 10 });
    const post = (count: number) => times(count, (index) => at(2026, 12, 3 - index * 7, 19));
    assert.ok(!tell_story({ views, posts: post(4) }).characters.includes("bee"));
    assert.ok(tell_story({ views, posts: post(24) }).characters.includes("bee"));
  });

  test("is neutral when nothing stands out", () => {
    const { characters, say } = tell_story({ views: plain });
    assert.deepEqual(characters, ["bear"]);
    assert.match(say("character"), /^Your scroll animal Bear 300 videos on 30 days\. A bit of everything\./);
  });

  test("is Hummingbird below 300 videos or 14 days", () => {
    assert.deepEqual(tell_story({ views: plain.slice(1) }).characters, ["hummingbird"]);
    assert.deepEqual(tell_story({ views: scroll({ days: 13, per_day: 30 }) }).characters, ["hummingbird"]);
    assert.match(tell_story({ views: scroll({ days: 5, per_day: 8 }) }).say("character"), /40 videos on 5 days\./);
  });

  test("never starts with the nights or the days someone used TikTok", () => {
    assert.deepEqual(tell_story({ views: by_parts(0, 0, 0, 10) }).characters, ["bear", "hedgehog"]);
    const views = by_parts(0, 0, 0, 10);
    const characters = tell_story({ views, posts: moments(7) }).characters;
    assert.deepEqual(characters, ["bee", "hedgehog", "bear"]);
  });

  test("a clock character needs its part of the day to win on the hours slide", () => {
    const views = by_parts(0, 0, 49, 51);
    assert.equal(tell_story({ views }).stats.watch?.winner, null);
    assert.deepEqual(tell_story({ views }).characters, ["bear"]);
  });

  test("a strong night replaces the weakest of three", () => {
    const views = by_parts(0, 0, 0, 10);
    const others = { likes: like(views, 250), saves: moments(60) };
    assert.deepEqual(tell_story({ views, ...others, posts: moments(7) }).characters.slice(1), [
      tell_story({ views, ...others }).characters[1],
      "hedgehog",
    ]);
  });

  test("goes by the strongest count when there is no watch history", () => {
    const person = { likes: plain, saves: moments(300), posts: moments(10), searches: search(49) };
    assert.deepEqual(tell_story(person).characters, ["squirrel", "bee", "koala"]);
    assert.match(tell_story({ likes: plain }).say("character"), /^Your scroll animal Koala You liked 300 videos\./);
  });

  test("follows the rules for anyone", () => {
    const random = create_random(11);
    for (let index = 0; index < 150; index += 1) {
      const days = random.pick([5, 14, 40, 100])!;
      const views = scroll({
        days,
        per_day: random.pick([2, 10, 40])!,
        hour: random.pick([1, 6, 12, 20])!,
        seconds: random.pick([2, 8, 30])!,
        age: random.pick([HOUR, 5 * DAY, 500 * DAY])!,
      });
      const some = () => moments(random.pick([0, 5, 20, 100])!);
      const person: Person = {
        username: "me",
        views: random.next() < 0.8 ? views : undefined,
        likes: like(views, random.pick([0, 1, 20, 100])!),
        saves: some(),
        shares: some(),
        posts: some(),
        comments: comment(some().length),
        searches: search(random.pick([0, 20, 200, 800])!),
        chats: receive(random.pick([0, 60, 400])!),
      };
      if (!person.views && person.likes!.length + person.saves!.length === 0) continue;

      const { characters, stats } = tell_story(person);
      const axes = characters.map((id) => CHARACTERS[id].axis as string);
      const is_about_when = (axis: string) => axis === "clock" || axis === "days";
      assert.ok(characters.length >= 1 && characters.length <= 3, String(characters));
      assert.equal(new Set(axes).size, axes.length, `one for each trait: ${characters}`);
      assert.ok(!is_about_when(axes[0]!), `first: ${characters}`);
      assert.ok(axes.filter(is_about_when).length <= 1, String(characters));
      if (characters.includes("hedgehog")) assert.equal(stats.watch?.winner, 3);
      if (characters.includes("rooster")) assert.equal(stats.watch?.winner, 0);
    }
  });
});

describe("a character's fact is true", () => {
  test("nobody liked 10 in 10 videos because the file has more likes than videos", () => {
    const likes = [...like(plain, 100), ...scroll({ days: 30, per_day: 15 })];
    const { slides, characters, say } = tell_story({ views: plain, likes });
    assert.ok(!slides.includes("likes"), "the likes slide knows that the two lists don't belong together");
    for (const id of characters) assert.doesNotMatch(say("character", "you", null, id), /in 10 videos/);
  });

  test("nobody sent on 10 in 10 videos because they shared more than came up", () => {
    const views = [...scroll({ until: [2026, 2, 1], days: 20, per_day: 20 }), ...scroll({ days: 2, per_day: 5 })];
    const { characters, say } = tell_story({ views, shares: moments(30) });
    for (const id of characters) assert.doesNotMatch(say("character", "you", null, id), /in 10 videos/);
  });

  test("Bear says nothing about comments and chats the file doesn't have", () => {
    const { characters, say } = tell_story({ likes: like(plain, 25) });
    assert.deepEqual(characters, ["bear"]);
    assert.doesNotMatch(say("character"), /comments|chats/);
  });
});
