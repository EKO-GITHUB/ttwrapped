import { format_count, pluralize } from "@/lib/format";
import { Slide_Id } from "@/stores/slide_sources";
import { format_age, format_minutes, format_ratio, round_hours, round_minutes } from "@/stores/story/number_text";
import { get_chat_view } from "@/stores/story/slide_copy";
import { DAY_PART_NAMES, format_day, format_story_period, with_year } from "@/stores/story/story_text";
import { Card_Fact, Character_Copy, Comment_Facts, Scroll_Title_Copy, Story_Stats } from "@/stores/story/story_types";
import { USAGE_STUDY, get_study_fact, get_study_place } from "@/stores/story/usage_study";

export type Card_Kind = "with_totals" | "without_totals";

export const CARD_FACT_IDS = [
  "videos",
  "hours",
  "day",
  "hearts",
  "chats",
  "searches",
  "saves",
  "minutes",
  "part",
  "crowd",
  "emoji",
  "ratio",
  "age",
  "pace",
] as const;

export type Card_Fact_Id = (typeof CARD_FACT_IDS)[number];

export const MAX_CARD_FACTS = 4;

/** Facts that say how much or when. The others are safe to show anyone. */
const TOTALS: readonly Card_Fact_Id[] = [
  "videos",
  "hours",
  "day",
  "hearts",
  "chats",
  "searches",
  "saves",
  "minutes",
  "part",
  "crowd",
];
const DEFAULT_TOTALS: readonly Card_Fact_Id[] = ["videos", "hours", "day", "hearts", "chats", "searches", "saves"];
const MAX_DEFAULT_TOTALS = 3;

const MIN_EMOJI_COMMENTS = 5;
const MIN_SAVES = 10;
const MAX_RATIO = 1000;

/** Flags and religious symbols say more about a person than they may want on a card. */
const SENSITIVE_EMOJI = /\p{Regional_Indicator}|[🛐🕉✡☸☯✝☦☪☮🕎🔯🪯📿🕌⛪🕍🛕🕋🏴🏳]/u;

export const CARD_NAMES: Record<Card_Kind, string> = {
  with_totals: "With my totals",
  without_totals: "Without my totals",
};

/** The facts a card can show, in order. Each needs its slide in the story, so a card never says more than the story. */
export function get_card_fact_ids(kind: Card_Kind, stats: Story_Stats, slide_ids: Slide_Id[]): Card_Fact_Id[] {
  return CARD_FACT_IDS.filter(
    (id) => (kind === "with_totals" || !TOTALS.includes(id)) && get_card_fact(id, stats, slide_ids) !== null,
  );
}

export function get_default_card_facts(kind: Card_Kind, stats: Story_Stats, slide_ids: Slide_Id[]): Card_Fact_Id[] {
  const available = get_card_fact_ids(kind, stats, slide_ids);
  const totals = available.filter((id) => DEFAULT_TOTALS.includes(id)).slice(0, MAX_DEFAULT_TOTALS);
  return [...totals, ...available.filter((id) => !TOTALS.includes(id))].slice(0, MAX_CARD_FACTS);
}

export function get_card_fact(id: Card_Fact_Id, stats: Story_Stats, slide_ids: Slide_Id[]): Card_Fact | null {
  const { watch, likes, chats, searches, saves, comments, period } = stats;
  const has_slide = (slide: Slide_Id) => slide_ids.includes(slide);

  switch (id) {
    case "videos":
      return watch && has_slide("feed") ? { value: format_count(watch.count), label: "videos in my feed" } : null;
    case "hours": {
      if (!watch || !has_slide("time")) return null;
      const hours = pluralize(round_hours(watch.total_hours), "hour", "hours");
      return { value: `about ${hours}`, label: "on TikTok, estimated" };
    }
    case "day": {
      if (!watch || !has_slide("day")) return null;
      const { day } = watch.busiest_day;
      const value = format_day(day, { weekday: "short", month: "short", day: "numeric", ...with_year(day, period) });
      return { value, label: "my busiest day" };
    }
    case "hearts":
      return likes && !watch && has_slide("likes") ? { value: format_count(likes.count), label: "hearts given" } : null;
    case "chats": {
      const view = chats && has_slide("chats") ? get_chat_view(chats) : null;
      return view?.has_videos ? { value: format_count(view.count), label: "videos in my chats" } : null;
    }
    case "searches":
      return searches && has_slide("searches")
        ? { value: format_count(searches.count), label: "TikTok searches" }
        : null;
    case "saves":
      return saves !== null && saves >= MIN_SAVES
        ? { value: format_count(saves), label: "videos saved for later" }
        : null;
    case "minutes": {
      if (!watch || !has_slide("time")) return null;
      return { value: `about ${format_minutes(round_minutes(watch.minutes_per_day))}`, label: "on a day with TikTok" };
    }
    case "part": {
      const name = watch && watch.winner !== null && has_slide("hours") ? DAY_PART_NAMES[watch.winner] : null;
      return name ? { value: name, label: "my TikTok hours" } : null;
    }
    case "crowd": {
      const place = has_slide("crowd") ? get_study_place(stats) : null;
      return place ? { value: get_study_fact(place), label: `of ${USAGE_STUDY.people} people, by videos a day` } : null;
    }
    case "emoji": {
      const emoji = has_slide("comments") && comments?.emoji.find(is_for_everyone);
      return emoji ? { value: emoji.glyph, label: "an emoji I use a lot" } : null;
    }
    case "ratio":
      return likes?.ratio && likes.ratio <= MAX_RATIO && has_slide("likes")
        ? { value: format_ratio(likes.ratio), label: "videos I gave a heart" }
        : null;
    case "age":
      return watch && has_slide("age")
        ? { value: format_age(watch.age.median), label: "a typical video in my feed" }
        : null;
    case "pace": {
      if (!watch || watch.seconds_per_video === null || !has_slide("feed")) return null;
      const seconds = Math.max(1, Math.round(watch.seconds_per_video));
      return { value: pluralize(seconds, "second", "seconds"), label: "before I typically swipe" };
    }
  }
}

function is_for_everyone({ glyph, comments }: Comment_Facts["emoji"][number]) {
  return comments >= MIN_EMOJI_COMMENTS && !SENSITIVE_EMOJI.test(glyph);
}

/** What the switches on the share dialog call a fact. */
export const CARD_FACT_LABELS: Record<Card_Fact_Id, string> = {
  videos: "Videos in my feed",
  hours: "Hours in all",
  day: "My busiest day",
  hearts: "Hearts given",
  chats: "Videos in my chats",
  searches: "Number of searches",
  saves: "Videos saved for later",
  minutes: "Time on a day with TikTok",
  part: "My TikTok hours",
  crowd: "Me and the people in a study",
  emoji: "An emoji I use a lot",
  ratio: "How often I give a heart",
  age: "How old a typical video was",
  pace: "Seconds before I swipe",
};

export function get_card_description(
  scroll_title: Scroll_Title_Copy | null,
  character: Character_Copy,
  facts: Card_Fact[],
  does_show_fact: boolean,
  footer: string,
) {
  const sentences = [
    ...(scroll_title ? [`My scroll title: ${scroll_title.title}, for ${scroll_title.habits.join(" and ")}.`] : []),
    `My scroll animal: ${character.name}.`,
    ...(does_show_fact ? [character.fact] : []),
    character.line,
    ...facts.map(({ value, label }) => `${label.charAt(0).toUpperCase()}${label.slice(1)}: ${value}.`),
    `${footer}.`,
  ];
  return sentences.join(" ");
}

export function get_image_footer(stats: Story_Stats, is_demo: boolean, username: string | null = null) {
  if (is_demo) return "Demo data, not a real person";
  return `${username ? `@${username} on TikTok` : "TikTok"}, ${format_story_period(stats)}`;
}
