import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { create_random } from "@/demo_data_generator/create_random";
import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import { list_message_names } from "@/i18n/format_message";
import { LANGUAGES, LANGUAGE_CODES } from "@/i18n/languages";
import { set_texts, t } from "@/i18n/texts";
import { SCALES, map_scales } from "@/lib/habit_counts/scales";
import { CARD_FACT_IDS, get_card_fact_label, get_card_name, get_image_footer } from "@/stores/story/card_facts";
import { get_friend_numbers, list_numbers } from "@/stores/story/friend_numbers";
import { HABIT_IDS, TITLE_IDS, get_title_text } from "@/stores/story/scroll_title";
import { count_words, get_question, get_slide_label } from "@/stores/story/slide_copy";
import { format_story_period } from "@/stores/story/story_text";
import { read_messages, use_language } from "../../use_language";
import {
  DAY,
  Person,
  at,
  chat,
  create_link,
  invent_person,
  like,
  scroll,
  tell_story,
  tell_story_of,
  tidy,
  times,
  with_habit_counts,
  with_locale,
} from "./made_up_people";

const plain = scroll({ days: 120, per_day: 10 });
const often = scroll({ days: 120, per_day: 100 });
const moments = (count: number) => times(count, (index) => at(2026, 12, 3 - (index % 30), 19, 0, index));
const share = (count: number, by: string) => moments(count).map((time) => ({ time, by }));
const ann = chat("ann", "mia.k", { messages: 60 });
const only_received = ann.map((message) =>
  message.from === "ann" ? { ...message, content: create_link(message.time - DAY) } : message,
);

/** Videos on a day with TikTok and such days out of 10, for every place in the study. */
const PACES = [
  [10, 10],
  [60, 10],
  [100, 10],
  [200, 10],
  [60, 5],
  [100, 6],
  [100, 2],
  [200, 6],
  [200, 3],
] as const;

/** What hardly any invented person has. */
const rare_people: Person[] = [
  { views: scroll({ days: 120, per_day: 700, seconds: 1 }) },
  { views: often, likes: like(often, 4), comments: moments(3).map((time) => ({ time, text: "ok" })) },
  { views: scroll({ age: 100 * DAY }) },
  { views: scroll({ age: 500 * DAY }), saves: moments(60) },
  { views: [1, 7, 13, 19].flatMap((hour) => scroll({ hour })) },
  { views: [...plain, ...[3, 5].map((day) => ({ time: at(2026, 11, day, 4, 45), link: "" }))] },
  { views: plain.filter(({ time }) => new Date(time).getDay() !== 1) },
  { views: [...scroll({ until: [2026, 9, 30], days: 61 }), ...scroll({ until: [2026, 12, 3], days: 33 })] },
  { views: plain, searches: moments(60).map((time, index) => ({ time, term: index < 30 ? "a" : "b" })) },
  { views: scroll({ days: 30, per_day: 10 }), searches: moments(600).map((time) => ({ time, term: "a" })) },
  { username: "mia.k", views: plain, chats: { ann: only_received } },
  ...["whatsapp", "copy", "sms", "email"].flatMap((by) =>
    [share(12, by), [...share(12, by), ...share(3, "discord")]].map((shares) => ({
      username: "mia.k",
      views: plain,
      chats: { ann },
      shares,
    })),
  ),
  ...PACES.map(([per_day, days]) => ({
    views: scroll({ per_day, days: 31 }).filter((_, index) => Math.floor(index / per_day) % 10 < days),
  })),
];

const random = create_random(3);
const invented_people = times(40, () => invent_person(random));

const stories = [
  ...[...rare_people, ...invented_people].map((person) => tell_story(person)),
  tell_story_of(generate_demo_data(), Date.now()),
];

afterEach(() => use_language("en"));

test("a period names its year once, on the first date where dates begin with it", () => {
  const tell = (language: "en" | "zh" | "ja", days: number) => {
    use_language(language);
    return tidy(format_story_period(tell_story({ views: scroll({ days, per_day: 10 }) }).stats));
  };
  assert.match(tell("en", 100), /^[A-Z][a-z]+ \d+ to Dec \d+, 2026$/);
  assert.match(tell("ja", 100), /^2026年\d+月\d+日～12月\d+日$/);
  assert.match(tell("zh", 100), /^2026年\d+月\d+日至12月\d+日$/);
  assert.match(tell("ja", 360), /^2025年\d+月\d+日～2026年12月\d+日$/);
  assert.match(tell("ja", 1), /^2026年12月\d+日$/);
});

describe("stories in every language", () => {
  for (const language of LANGUAGE_CODES) {
    test(LANGUAGES[language].name, () => {
      use_language(language);
      for (const clock of ["en-US", "en-GB"] as const) {
        with_locale(clock, () => {
          for (const story of stories) {
            for (const text of list_strings(story)) assert.doesNotMatch(text, /[{}]|undefined|NaN|\s\s|\.\.|^\s*$/);
            for (const id of story.slides) assert.ok(story.copy(id).headline.trim(), `${id} has no headline`);
          }
        });
      }
    });
  }
});

test("the slides are chosen before the texts are loaded", () => {
  set_texts("de", {});
  const comments = [{ time: at(2021, 5, 16), text: "hello" }, ...moments(30).map((time) => ({ time, text: "ok" }))];
  const { slides } = tell_story({ views: plain, likes: like(plain, 200), comments });
  assert.ok(slides.includes("comments") && slides.includes("title"), String(slides));
});

test("a language can leave out what stands above or below a headline", () => {
  const { copy } = tell_story({ views: plain, likes: like(plain, 200) });
  const texts = read_messages("en");
  const story = { ...texts.story, feed_kicker_you: "", feed_text_you: "", likes_text_you: "" };
  set_texts("en", { ...texts, story });
  assert.equal(copy("feed").kicker, undefined);
  assert.deepEqual(copy("feed").sentences, []);
  assert.match(copy("likes").sentences[0] ?? "", /^Hearts for everyone! A typical/);
});

test("words are counted in languages without spaces", () => {
  const count = (kicker: string, headline: string, text: string) =>
    count_words({ kicker, headline, sentences: [text], read_aloud: "" });
  assert.equal(count("Since June 7", "10,727", "videos came up in your feed."), 10);
  use_language("ja");
  assert.ok(count("6月7日から", "10,727本", "の動画がフィードに流れてきました。") >= 10);
  use_language("zh");
  assert.ok(count("从6月7日起", "10,727", "个视频出现在你的推荐页。") >= 8);
});

test("every text of the story is said to somebody", () => {
  const texts = read_messages("en");
  const story = Object.entries(texts.story).map(([key, text]) => {
    const values = list_message_names(text).map((name) => `{${name}}`);
    return [key, `[${key}] ${values.join(" ")}`];
  });
  set_texts("en", { ...texts, story: Object.fromEntries(story) as typeof texts.story });
  const crowd = map_scales((id) => [...SCALES[id].edges.map(() => 100), 100]);
  const said = [
    ...stories.flatMap(list_strings),
    ...with_habit_counts(crowd, () => stories.flatMap(({ slide_strings }) => slide_strings("you"))),
    // There are more titles than people here.
    ...TITLE_IDS.map(get_title_text),
    ...HABIT_IDS.map((id) => t(`story.${id}_word`)),
  ].join("\n");
  assert.deepEqual(
    Object.keys(texts.story).filter((key) => !said.includes(`[${key}]`)),
    [],
  );
});

/** Everything the app says about somebody's story, with what they have to ask for and what goes to a friend. */
function list_strings({ stats, slides, characters, uncover, all_strings }: ReturnType<typeof tell_story>) {
  const questions = slides.flatMap((id) => get_question(id, stats) ?? []);
  return [
    ...all_strings(),
    ...slides.flatMap(uncover).filter(Boolean),
    ...slides.map(get_slide_label),
    ...questions.flatMap(({ kicker, question, options, skip }) => [
      ...[kicker, question, skip],
      ...options.map(({ label }) => label),
    ]),
    ...[get_card_name("with_totals"), get_card_name("without_totals"), ...CARD_FACT_IDS.map(get_card_fact_label)],
    ...[get_image_footer(stats, true), get_image_footer(stats, false, "some.one")],
    ...list_numbers(get_friend_numbers({ stats, character: characters[0]!, slide_ids: slides }, true)).flatMap(
      ({ label, mine }) => [label, mine],
    ),
  ].map(tidy);
}
