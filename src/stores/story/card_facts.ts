import { t } from "@/i18n/texts";
import { format_count, format_minutes } from "@/lib/format";
import { Slide_Id } from "@/stores/slide_sources";
import { format_age, format_ratio, round_hours, round_minutes } from "@/stores/story/number_text";
import { get_chat_view } from "@/stores/story/slide_copy";
import {
  format_day,
  format_story_period,
  get_day_part_name,
  join_sentences,
  with_year,
} from "@/stores/story/story_text";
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

export function get_card_name(kind: Card_Kind) {
  return t(`story.card_name_${kind}`);
}

/** What the switches on the share dialog call a fact. */
export function get_card_fact_label(id: Card_Fact_Id) {
  return t(`story.card_${id}_switch`);
}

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
  const shown = get_shown_value(id, stats, slide_ids);
  if (shown === null) return null;
  // The label says what was counted, so its words can depend on the number above it.
  const count = typeof shown === "number" ? shown : 0;
  const value = typeof shown === "number" ? format_count(shown) : shown;
  return {
    value,
    label: t(`story.card_${id}_label`, { count, people: USAGE_STUDY.people }),
    described: t(`story.card_${id}_described`, { value, people: USAGE_STUDY.people }),
  };
}

function get_shown_value(id: Card_Fact_Id, stats: Story_Stats, slide_ids: Slide_Id[]): number | string | null {
  const { watch, likes, chats, searches, saves, comments, period } = stats;
  const has_slide = (slide: Slide_Id) => slide_ids.includes(slide);

  switch (id) {
    case "videos":
      return watch && has_slide("feed") ? watch.count : null;
    case "hours":
      return watch && has_slide("time") ? t("story.card_hours_value", { hours: round_hours(watch.total_hours) }) : null;
    case "day": {
      if (!watch || !has_slide("day")) return null;
      const { day } = watch.busiest_day;
      return format_day(day, { weekday: "short", month: "short", day: "numeric", ...with_year(day, period) });
    }
    case "hearts":
      return likes && !watch && has_slide("likes") ? likes.count : null;
    case "chats": {
      const view = chats && has_slide("chats") ? get_chat_view(chats) : null;
      return view?.has_videos ? view.count : null;
    }
    case "searches":
      return searches && has_slide("searches") ? searches.count : null;
    case "saves":
      return saves !== null && saves >= MIN_SAVES ? saves : null;
    case "minutes":
      return watch && has_slide("time")
        ? t("story.card_minutes_value", { duration: format_minutes(round_minutes(watch.minutes_per_day)) })
        : null;
    case "part":
      return watch && watch.winner !== null && has_slide("hours") ? get_day_part_name(watch.winner) : null;
    case "crowd": {
      const place = has_slide("crowd") ? get_study_place(stats) : null;
      return place && get_study_fact(place);
    }
    case "emoji":
      return (has_slide("comments") && comments?.emoji.find(is_for_everyone)?.glyph) || null;
    case "ratio":
      return likes?.ratio && likes.ratio <= MAX_RATIO && has_slide("likes") ? format_ratio(likes.ratio) : null;
    case "age":
      return watch && has_slide("age") ? format_age(watch.age.median) : null;
    case "pace":
      return watch && watch.seconds_per_video !== null && has_slide("feed")
        ? t("story.card_pace_value", { seconds: Math.max(1, Math.round(watch.seconds_per_video)) })
        : null;
  }
}

function is_for_everyone({ glyph, comments }: Comment_Facts["emoji"][number]) {
  return comments >= MIN_EMOJI_COMMENTS && !SENSITIVE_EMOJI.test(glyph);
}

export function get_card_description(
  scroll_title: Scroll_Title_Copy | null,
  character: Character_Copy,
  facts: Card_Fact[],
  does_show_fact: boolean,
  footer: string,
) {
  return join_sentences([
    scroll_title &&
      t("story.title_read_aloud_me", {
        title: scroll_title.title,
        first: scroll_title.habits[0],
        second: scroll_title.habits[1],
      }),
    t("story.card_described_animal", { name: character.name }),
    does_show_fact && character.fact,
    character.line,
    ...facts.map(({ described }) => described),
    t("story.footer_described", { footer }),
  ]);
}

export function get_image_footer(stats: Story_Stats, is_demo: boolean, username: string | null = null) {
  if (is_demo) return t("story.footer_demo");
  const period = format_story_period(stats);
  return username ? t("story.footer_username", { username: `@${username}`, period }) : t("story.footer", { period });
}
