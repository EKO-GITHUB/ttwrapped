import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { create_random } from "@/demo_data_generator/create_random";
import { LANGUAGE_CODES } from "@/i18n/languages";
import { CHARACTERS } from "@/stores/story/characters";
import {
  HABIT_IDS,
  TITLE_IDS,
  find_scroll_title,
  get_habits,
  get_scroll_title,
  get_title_text,
} from "@/stores/story/scroll_title";
import { use_language } from "../../use_language";
import { DAY, HOUR, Person, at, like, scroll, tell_story, times } from "./made_up_people";

const moments = (count: number) => times(count, (index) => at(2026, 12, 3 - (index % 30), 19, 0, index));
const plain = scroll({ days: 30, per_day: 10 });

afterEach(() => use_language("en"));

describe("the scroll title", () => {
  test("is for the two strongest habits", () => {
    const person = { views: plain, likes: like(plain, 120), saves: moments(10), posts: moments(8) };
    const { stats, slides, say } = tell_story(person);
    assert.deepEqual(
      get_habits(stats).map(({ id, rating }) => [id, rating]),
      [
        ["koala", 5],
        ["squirrel", 4],
        ["bee", 3],
        ["cheetah", 1],
      ],
    );
    assert.equal(find_scroll_title(stats)?.id, "koala_squirrel");
    assert.deepEqual(get_scroll_title(stats), {
      title: "Scrapbooker",
      habits: ["lots of hearts", "saved videos"],
      reason: "The title for lots of hearts and saved videos.",
    });
    assert.ok(slides.includes("title"));
    assert.match(say("title"), /^Your scroll title Scrapbooker The title for lots of hearts and saved videos\./);
  });

  test("is the same whichever of the two is stronger", () => {
    const tell = (likes: number, saves: number) =>
      get_scroll_title(tell_story({ views: plain, likes: like(plain, likes), saves: moments(saves) }).stats);
    assert.deepEqual(tell(120, 10)?.habits, ["lots of hearts", "saved videos"]);
    assert.deepEqual(tell(30, 100)?.habits, ["saved videos", "lots of hearts"]);
    assert.equal(tell(120, 10)?.title, tell(30, 100)?.title);
  });

  test("exists for every two habits that can go together, and each is different", () => {
    const pairs = HABIT_IDS.flatMap((first, index) =>
      HABIT_IDS.slice(index + 1)
        .filter((second) => CHARACTERS[first].axis !== CHARACTERS[second].axis)
        .map((second) => `${first}_${second}`),
    );
    assert.deepEqual([...TITLE_IDS], pairs);
    for (const language of LANGUAGE_CODES) {
      use_language(language);
      const titles = TITLE_IDS.map(get_title_text);
      assert.deepEqual(
        titles.filter((title, index) => titles.indexOf(title) !== index),
        [],
        language,
      );
    }
  });

  test("a habit stands out from three bars and is full at five", () => {
    const rate = (likes: number) =>
      get_habits(tell_story({ views: plain, likes: like(plain, likes) }).stats).find(({ id }) => id === "koala")
        ?.rating;
    assert.equal(rate(29), 2);
    assert.equal(rate(30), 3);
    assert.equal(rate(119), 4);
    assert.equal(rate(120), 5);
  });

  test("only calls a habit strong when it stands out", () => {
    const tell = (likes: number) => {
      const { stats } = tell_story({ views: plain, likes: like(plain, likes), comments: [] });
      const scroll_title = get_scroll_title(stats);
      return { ratings: get_habits(stats).map(({ rating }) => rating), ...scroll_title };
    };
    const one = tell(60);
    assert.ok(one.ratings[0]! >= 3 && one.ratings[1]! < 3);
    assert.deepEqual([one.habits, one.reason], [["lots of hearts"], "The title for lots of hearts above all."]);
    const none = tell(15);
    assert.ok(none.ratings[0]! < 3);
    assert.deepEqual([none.habits, none.reason], [[], "No habit stands out, so this is the title that comes closest."]);
  });

  test("needs two habits and a watch history", () => {
    assert.ok(!tell_story({ views: plain }).slides.includes("title"));
    assert.ok(!tell_story({ likes: plain, posts: moments(20), saves: moments(50) }).slides.includes("title"));
  });

  test("goes with the animal, for anyone", () => {
    const random = create_random(5);
    for (let index = 0; index < 100; index += 1) {
      const views = scroll({
        days: 30,
        per_day: random.pick([10, 40])!,
        hour: random.pick([1, 12, 20])!,
        seconds: random.pick([2, 8, 30])!,
        age: random.pick([HOUR, 5 * DAY, 500 * DAY])!,
      });
      const some = () => moments(random.pick([0, 5, 20, 100])!);
      const person: Person = {
        views,
        likes: like(views, random.pick([0, 5, 60])!),
        saves: some(),
        shares: some(),
        posts: some(),
      };
      const { stats, characters } = tell_story(person);
      const habits = get_habits(stats);
      assert.equal(get_scroll_title(stats) !== null, habits.length >= 2);
      if (!habits[0] || habits[0].rating < 3) assert.equal(CHARACTERS[characters[0]!].axis, "neutral");
      else assert.equal(characters[0], habits[0].id);
    }
  });
});
