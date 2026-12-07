import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { create_random } from "@/demo_data_generator/create_random";
import { CHARACTERS, Character_Id } from "@/stores/story/characters";
import { get_habits, get_scroll_name, is_scroll_name } from "@/stores/story/scroll_name";
import { DAY, HOUR, Person, at, like, scroll, tell_story, times } from "./made_up_people";

const moments = (count: number) => times(count, (index) => at(2026, 12, 3 - (index % 30), 19, 0, index));
const plain = scroll({ days: 30, per_day: 10 });

describe("the scroll name", () => {
  test("has a syllable for each of the three strongest habits, strongest first", () => {
    const { stats, slides, say } = tell_story({
      views: plain,
      likes: like(plain, 120),
      saves: moments(10),
      posts: moments(20),
    });
    assert.deepEqual(
      get_habits(stats).map(({ syllable, rating }) => [syllable, rating]),
      [
        ["Wa", 5],
        ["Tu", 4],
        ["Da", 4],
        ["Zi", 1],
      ],
    );
    assert.deepEqual(get_scroll_name(stats), { name: "WaTuDa", words: "warm, tucking away, daring" });
    assert.ok(slides.includes("name"));
    assert.match(say("name"), /^Your scroll name WaTuDa /);
  });

  test("a habit stands out from three bars and is full at five", () => {
    const rate = (likes: number) =>
      get_habits(tell_story({ views: plain, likes: like(plain, likes) }).stats).find(
        ({ syllable }) => syllable === "Wa",
      )?.rating;
    assert.equal(rate(29), 2);
    assert.equal(rate(30), 3);
    assert.equal(rate(119), 4);
    assert.equal(rate(120), 5);
  });

  test("needs two habits and a watch history", () => {
    assert.ok(!tell_story({ views: plain }).slides.includes("name"));
    assert.ok(!tell_story({ likes: plain, posts: moments(20), saves: moments(50) }).slides.includes("name"));
  });

  test("fits the animal, never repeats a habit and survives a link, for anyone", () => {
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
      const name = get_scroll_name(stats);
      const [strongest] = get_habits(stats);
      if (name) assert.ok(is_scroll_name(name.name), name.name);
      if (!strongest || strongest.rating < 3) assert.equal(CHARACTERS[characters[0]!].axis, "neutral");
      else assert.deepEqual(get_syllable(characters[0]!), strongest.syllable);
    }
  });

  test("a made-up link can't hold another word", () => {
    for (const text of ["", "Wa", "WaWa", "WaSe", "WaZiVoNe", "Wazi", "waZi", "WaXx", " WaZi", "WaZi!"]) {
      assert.ok(!is_scroll_name(text), text);
    }
    assert.ok(is_scroll_name("WaZi"));
  });
});

function get_syllable(id: Character_Id) {
  const character = CHARACTERS[id];
  return "habit" in character ? character.habit.syllable : undefined;
}
