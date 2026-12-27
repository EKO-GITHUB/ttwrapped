import { Message_Values } from "@/i18n/format_message";
import { t } from "@/i18n/texts";
import { Habit_Scale, get_compared_score } from "@/stores/story/compare_habits";
import {
  HABIT_VALUES,
  MIN_VIDEOS,
  get_age_share,
  get_pace,
  get_per_video,
  get_searches_per_day,
  get_sent_per_video,
} from "@/stores/story/habit_values";
import { get_ratio_values, get_tenths, round_ratio } from "@/stores/story/number_text";
import { format_start, get_part_span } from "@/stores/story/story_text";
import { Character_Copy, Story_Stats, Voice } from "@/stores/story/story_types";

type Axis =
  "likes" | "pace" | "clock" | "days" | "comments" | "sending" | "saves" | "age" | "searches" | "posts" | "neutral";

/** Its words are the messages that start with its id. */
type Character = {
  /** What counts for the scroll title. Animals about when somebody is on TikTok have none. */
  habit?: Habit_Scale;
  axis: Axis;
  /** The trait, or null when the file says too little about it. */
  get_value: (stats: Story_Stats) => number | null;
  /**
   * Where a trait starts to stand out, and where it couldn't be much stronger, unless it is compared with other people. Those
   * of elephant, octopus and raccoon are rough, from the first people who shared their habits: about a quarter stand out.
   */
  at: number;
  full: number;
  get_fact: (stats: Story_Stats) => Message_Values;
};

const MIN_FREE_SPIRIT_DAYS = 30;
const SHORT_VISIT_VIDEOS = 300;
const SHORT_VISIT_DAYS = 14;
const MAX_CHARACTERS = 3;

export const CHARACTERS = {
  koala: {
    habit: { scale: "likes", end: "more" },
    axis: "likes",
    get_value: (stats) => get_per_video(stats, stats.likes?.count, 20),
    at: 0.1,
    full: 0.4,
    get_fact: ({ likes }) =>
      likes?.ratio ? get_ratio_values(likes.ratio) : { kind: "total", count: likes?.count ?? 0 },
  },
  cat: {
    habit: { scale: "likes", end: "less" },
    axis: "likes",
    get_value: (stats) => invert(get_per_video(stats, stats.likes?.count, 5)),
    at: 33,
    full: 500,
    get_fact: ({ likes }) => ({ count: round_ratio(likes?.ratio ?? 0) }),
  },
  cheetah: {
    habit: { scale: "pace", end: "less" },
    axis: "pace",
    get_value: (stats) => {
      const seconds = get_pace(stats);
      return seconds === null ? null : 1 / Math.max(1, seconds);
    },
    at: 1 / 5,
    full: 1 / 2,
    get_fact: ({ watch }) => ({ seconds: Math.max(1, Math.ceil(watch?.seconds_per_video ?? 0)) }),
  },
  elephant: {
    habit: { scale: "pace", end: "more" },
    axis: "pace",
    get_value: get_pace,
    at: 12.5,
    full: 45,
    get_fact: ({ watch }) => ({ seconds: Math.max(1, Math.floor(watch?.seconds_per_video ?? 0)) }),
  },
  hedgehog: {
    axis: "clock",
    get_value: (stats) => get_part_share(stats, 3),
    at: 0.3,
    full: 0.6,
    get_fact: (stats) => get_part_values(stats, 3),
  },
  rooster: {
    axis: "clock",
    get_value: (stats) => get_part_share(stats, 0),
    at: 0.3,
    full: 0.6,
    get_fact: (stats) => get_part_values(stats, 0),
  },
  dolphin: {
    axis: "days",
    get_value: ({ watch, period }) =>
      watch && period.days >= MIN_FREE_SPIRIT_DAYS ? period.days / watch.days_opened : null,
    at: 1.8,
    full: 6,
    get_fact: ({ watch, period }) => ({ opened: watch?.days_opened ?? 0, days: period.days }),
  },
  parrot: {
    habit: { scale: "comments", end: "more" },
    axis: "comments",
    get_value: (stats) => get_per_video(stats, stats.comments?.count, 10),
    at: 0.004,
    full: 0.05,
    get_fact: get_comment_values,
  },
  rabbit: {
    habit: { scale: "comments", end: "less" },
    axis: "comments",
    get_value: (stats) => invert(get_per_video(stats, stats.comments?.count, 3)),
    at: 500,
    full: 10_000,
    get_fact: get_comment_values,
  },
  pigeon: {
    habit: { scale: "sent", end: "more" },
    axis: "sending",
    get_value: (stats) => get_sent_per_video(stats, 10),
    at: 0.015,
    full: 0.12,
    get_fact: ({ shares }) => get_ratio_values((shares?.videos ?? 0) / Math.max(1, shares?.count ?? 0)),
  },
  octopus: {
    habit: { scale: "received", end: "more" },
    axis: "sending",
    get_value: ({ chats, period }) =>
      chats && chats.videos_received >= 20 ? chats.videos_received / (period.days / 7) : null,
    at: 55,
    full: 125,
    get_fact: ({ chats }) => ({ count: chats?.videos_received ?? 0 }),
  },
  squirrel: {
    habit: { scale: "saves", end: "more" },
    axis: "saves",
    get_value: (stats) => get_per_video(stats, stats.saves, 10),
    at: 0.008,
    full: 0.08,
    get_fact: ({ saves }) => ({ count: saves ?? 0 }),
  },
  penguin: {
    habit: { scale: "new_videos", end: "more" },
    axis: "age",
    get_value: (stats) => get_age_share(stats, 0),
    at: 0.25,
    full: 0.6,
    get_fact: (stats) => get_age_values(stats, 0),
  },
  dinosaur: {
    habit: { scale: "old_videos", end: "more" },
    axis: "age",
    get_value: (stats) => get_age_share(stats, 4),
    at: 0.06,
    full: 0.3,
    get_fact: (stats) => get_age_values(stats, 4),
  },
  raccoon: {
    habit: { scale: "searches", end: "more" },
    axis: "searches",
    get_value: (stats) => get_searches_per_day(stats, 20),
    at: 18,
    full: 35,
    get_fact: ({ searches }) => ({ count: searches?.count ?? 0 }),
  },
  bee: {
    habit: { scale: "posts", end: "more" },
    axis: "posts",
    get_value: (stats) => (stats.posts !== null && stats.posts >= 4 ? HABIT_VALUES.posts(stats) : null),
    at: 4,
    full: 30,
    get_fact: (stats) => ({ count: stats.posts ?? 0, start: format_start(stats) }),
  },
  bear: {
    axis: "neutral",
    get_value: () => null,
    at: 1,
    full: 2,
    get_fact: get_total_values,
  },
  hummingbird: {
    axis: "neutral",
    get_value: () => null,
    at: 1,
    full: 2,
    get_fact: get_total_values,
  },
} satisfies Record<string, Character>;

export type Character_Id = keyof typeof CHARACTERS;

/** Without a watch history there is nothing to measure a count against, so it is compared with a typical one. */
const WITHOUT_WATCH_HISTORY: {
  id: Character_Id;
  get_count: (stats: Story_Stats) => number | null | undefined;
  typical: number;
  minimum: number;
}[] = [
  { id: "koala", get_count: (stats) => stats.likes?.count, typical: 300, minimum: 50 },
  { id: "squirrel", get_count: (stats) => stats.saves, typical: 100, minimum: 20 },
  { id: "parrot", get_count: (stats) => stats.comments?.count, typical: 50, minimum: 20 },
  { id: "octopus", get_count: (stats) => stats.chats?.videos_received, typical: 50, minimum: 20 },
  { id: "raccoon", get_count: (stats) => stats.searches?.count, typical: 100, minimum: 50 },
  { id: "bee", get_count: (stats) => stats.posts, typical: 5, minimum: 3 },
];

/**
 * Up to three characters the file supports, from different traits; the story reveals the first. It never comes from the
 * time of day or the days opened, so nobody's nights end up on a card unless they choose that. Weak traits never fill a
 * place: a neutral character does, once.
 */
export function get_characters(stats: Story_Stats): Character_Id[] {
  const found = stats.watch ? find_traits(stats) : find_counts(stats);
  const neutral = get_neutral(stats);
  const first = found[0];
  if (!first || is_about_when(first)) found.unshift(neutral);
  else if (found.length < MAX_CHARACTERS) found.push(neutral);
  return found.slice(0, MAX_CHARACTERS);
}

/** Whether the fact is only the number of videos, which has its own place on the card unless somebody took it off. */
export function is_fact_a_total(id: Character_Id) {
  return CHARACTERS[id].axis === "neutral";
}

export function get_character_name(id: Character_Id) {
  return t(`story.${id}_name`);
}

export function get_character_copy(id: Character_Id, stats: Story_Stats, voice: Voice): Character_Copy {
  return {
    name: get_character_name(id),
    fact: t(`story.${id}_fact_${voice}`, CHARACTERS[id].get_fact(stats)),
    line: t(`story.${id}_line_${voice}`),
  };
}

function find_traits(stats: Story_Stats): Character_Id[] {
  const traits = (Object.keys(CHARACTERS) as Character_Id[])
    .map((id) => ({ id, score: get_score(id, stats) }))
    .filter((trait) => trait.score >= 0)
    .sort((a, b) => b.score - a.score);

  const chosen: typeof traits = [];
  for (const trait of traits) {
    const is_axis_taken = chosen.some((other) => CHARACTERS[other.id].axis === CHARACTERS[trait.id].axis);
    if (!is_about_when(trait.id) && !is_axis_taken && chosen.length < MAX_CHARACTERS) chosen.push(trait);
  }

  const about_when = traits.find((trait) => is_about_when(trait.id));
  const weakest = chosen[MAX_CHARACTERS - 1];
  if (about_when && (!weakest || about_when.score > weakest.score)) {
    chosen.splice(MAX_CHARACTERS - 1);
    chosen.push(about_when);
  }
  return chosen.map((trait) => trait.id);
}

function find_counts(stats: Story_Stats): Character_Id[] {
  return WITHOUT_WATCH_HISTORY.map(({ id, get_count, typical, minimum }) => {
    const count = get_count(stats) ?? 0;
    return { id, score: count >= minimum ? count / typical : 0 };
  })
    .filter((trait) => trait.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CHARACTERS)
    .map((trait) => trait.id);
}

/** 0 where the trait starts to stand out, 1 where it is full; below 0 the file doesn't show it. */
export function get_score(id: Character_Id, stats: Story_Stats) {
  const character: Character = CHARACTERS[id];
  const value = character.get_value(stats);
  if (value === null || !(value > 0)) return -Infinity;
  const compared = character.habit ? get_compared_score(character.habit, stats) : null;
  return compared ?? Math.log(value / character.at) / Math.log(character.full / character.at);
}

function get_neutral({ watch }: Story_Stats): Character_Id {
  const is_short = watch && (watch.count < SHORT_VISIT_VIDEOS || watch.days_opened < SHORT_VISIT_DAYS);
  return is_short ? "hummingbird" : "bear";
}

function is_about_when(id: Character_Id) {
  const { axis } = CHARACTERS[id];
  return axis === "clock" || axis === "days";
}

function invert(value: number | null) {
  return value === null ? null : 1 / value;
}

/** Only when the same part also wins on the hours slide, so the two can't disagree. */
function get_part_share({ watch }: Story_Stats, part: 0 | 3) {
  if (!watch || watch.count < MIN_VIDEOS || watch.winner !== part) return null;
  return watch.day_parts[part] / watch.count;
}

function get_part_values({ watch }: Story_Stats, part: 0 | 3) {
  return { share: watch?.part_windows[part] ?? 0, ...get_part_span(part) };
}

function get_age_values({ watch }: Story_Stats, layer: 0 | 4) {
  return { share: Math.round((100 * (watch?.age.layers[layer] ?? 0)) / (watch?.age.dated ?? 1)) };
}

/** The comments, or the videos for each when there were several. */
function get_comment_values({ watch, comments }: Story_Stats) {
  const count = comments?.count ?? 0;
  const ratio = (watch?.different ?? 0) / Math.max(1, count);
  return get_tenths(ratio) === null ? { kind: "rate", count: round_ratio(ratio) } : { kind: "total", count };
}

function get_total_values({ watch }: Story_Stats) {
  return { kind: watch ? "total" : "none", videos: watch?.count ?? 0, days: watch?.days_opened ?? 0 };
}
