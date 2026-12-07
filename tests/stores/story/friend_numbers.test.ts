import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { create_friend_hash, get_friend_numbers, list_numbers, read_friend_hash } from "@/stores/story/friend_numbers";
import { format_age, format_ratio } from "@/stores/story/number_text";
import { like, scroll, tell_story, tidy } from "./made_up_people";

const SITE = "https://ttwrapped.com/de";

describe("a friend's link", () => {
  const views = scroll({ days: 60, per_day: 20 });
  const context = get_context({ views, likes: like(views, 80), username: "mia.k" });
  const numbers = get_friend_numbers(context, true);
  const link = SITE + create_friend_hash(numbers);

  test("says the same when it is opened", () => {
    assert.deepEqual(read_friend_hash(new URL(link).hash), numbers);
    assert.deepEqual(
      list_numbers(numbers).map(({ label, mine }) => tidy(`${label}: ${mine}`)),
      [
        "Videos on a day with TikTok: 20",
        "Time on such a day, estimated: about 5 min",
        "Days with TikTok: 100 of every 100",
        "Videos that got a heart: 1 in 15",
        "A typical video was: 5 days old",
        "Half the feed was gone within: 8 seconds",
      ],
    );
  });

  test("has nothing a server would get, and no name", () => {
    const { pathname, search } = new URL(link);
    assert.deepEqual([pathname, search], ["/de", ""]);
    assert.ok(!link.includes("mia"));
  });

  test("leaves out how much somebody watches when they want that", () => {
    const without = get_friend_numbers(context, false);
    assert.deepEqual([without.videos, without.minutes, without.days], [undefined, undefined, undefined]);
    assert.deepEqual(
      list_numbers(numbers, without).map(({ label }) => label),
      ["Videos that got a heart", "A typical video was", "Half the feed was gone within"],
    );
  });

  test("says nothing the story leaves out as too uncertain", () => {
    const light = get_friend_numbers(get_context({ views: scroll({ days: 5, per_day: 8 }) }), true);
    assert.deepEqual([light.videos, light.minutes], [8, undefined]);
    const { age } = get_friend_numbers({ ...context, slide_ids: context.slide_ids.filter((id) => id !== "age") }, true);
    assert.equal(age, undefined);
  });

  test("is no more exact than the page", () => {
    const { watch, likes } = context.stats;
    for (let ratio = 1; ratio < 400; ratio *= 1.013) {
      const { hearts } = get_friend_numbers(
        { ...context, stats: { ...context.stats, likes: { ...likes!, ratio } } },
        true,
      );
      assert.equal(format_ratio(hearts!), format_ratio(ratio));
      if (ratio >= 4) assert.ok(Number.isInteger(hearts));
    }
    const links = new Set<number>();
    for (let median = 60_000; median < 3e11; median *= 1.01) {
      const age = { ...watch!.age, median };
      const numbers = get_friend_numbers({ ...context, stats: { ...context.stats, watch: { ...watch!, age } } }, true);
      assert.equal(format_age(numbers.age! * 3_600_000), format_age(median));
      links.add(numbers.age!);
    }
    assert.ok(links.size < 130, `${links.size}`);
  });

  test("shows nothing of a link that is damaged or made up", () => {
    assert.equal(read_friend_hash("#privacy"), undefined);
    for (const hash of [
      "#friend?",
      "#friend?character=nobody",
      "#friend?character=bear&videos=lots",
      "#friend?character=bear&minutes=5000",
      "#friend?character=__proto__",
    ]) {
      assert.equal(read_friend_hash(hash), null, hash);
    }
  });
});

function get_context(person: Parameters<typeof tell_story>[0]) {
  const { stats, characters, slides } = tell_story(person);
  return { stats, character: characters[0]!, slide_ids: slides };
}
