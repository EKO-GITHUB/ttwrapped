import { z } from "zod";
import { t } from "@/i18n/texts";
import { format_count, format_minutes } from "@/lib/format";
import { Slide_Id } from "@/stores/slide_sources";
import { CHARACTERS, Character_Id } from "@/stores/story/characters";
import {
  format_age,
  format_ratio,
  round_age_to_hours,
  round_minutes,
  round_to_shown_ratio,
} from "@/stores/story/number_text";
import { TITLE_IDS, find_scroll_title } from "@/stores/story/scroll_title";
import { Story_Stats } from "@/stores/story/story_types";

const FRIEND_HASH = "#friend?";
const HOUR = 60 * 60 * 1000;

const amount = (most: number) => z.coerce.number().min(0).max(most).optional();

/**
 * What a link for a friend holds: rates that also compare when one file covers half a year and the other a whole one. No
 * names, words or dates, so a made-up link can't put anything on the page that this app wouldn't say.
 */
const Friend_Numbers_Schema = z.object({
  character: z.enum(Object.keys(CHARACTERS) as [Character_Id, ...Character_Id[]]),
  title: z.enum(TITLE_IDS).optional(),
  /** Videos on a day with TikTok. */
  videos: amount(20_000),
  /** Estimated minutes on such a day. */
  minutes: amount(1440),
  /** Days with TikTok out of 100. */
  days: amount(100),
  /** Videos for each heart. */
  hearts: amount(1_000_000),
  /** Typical age of a video, in hours. */
  age: amount(200_000),
  /** Seconds before half the videos were gone. */
  seconds: amount(600),
});

export type Friend_Numbers = z.infer<typeof Friend_Numbers_Schema>;

type Number_Key = Exclude<keyof Friend_Numbers, "character" | "title">;

const HOW_MUCH: readonly Number_Key[] = ["videos", "minutes", "days"];

const ROWS: { id: Number_Key; format: (value: number) => string }[] = [
  { id: "videos", format: format_count },
  { id: "minutes", format: (minutes) => t("story.friend_minutes_value", { duration: format_minutes(minutes) }) },
  { id: "days", format: (days) => t("story.friend_days_value", { days }) },
  { id: "hearts", format: format_ratio },
  { id: "age", format: (hours) => format_age(hours * HOUR) },
  { id: "seconds", format: (seconds) => t("story.friend_seconds_value", { seconds }) },
];

/** Nothing the story left out as too uncertain, and nothing more exact than the page says it. */
export function get_friend_numbers(
  { stats, character, slide_ids }: { stats: Story_Stats; character: Character_Id; slide_ids: Slide_Id[] },
  has_how_much: boolean,
): Friend_Numbers {
  const { likes, period } = stats;
  const watch = slide_ids.includes("feed") ? stats.watch : null;
  const numbers: Friend_Numbers = {
    character,
    title: find_scroll_title(stats)?.id,
    videos: watch ? Math.round(watch.count / watch.days_opened) : undefined,
    minutes: watch && slide_ids.includes("time") ? round_minutes(watch.minutes_per_day) : undefined,
    days: watch ? Math.round((100 * watch.days_opened) / period.days) : undefined,
    hearts: likes?.ratio && slide_ids.includes("likes") ? round_to_shown_ratio(likes.ratio) : undefined,
    age: watch && slide_ids.includes("age") ? round_age_to_hours(watch.age.median) : undefined,
    seconds: watch?.seconds_per_video ? Math.max(1, Math.ceil(watch.seconds_per_video)) : undefined,
  };
  if (!has_how_much) for (const key of HOW_MUCH) delete numbers[key];
  return numbers;
}

/** Only what somebody has and, with `friend`, what both have. */
export function list_numbers(own: Friend_Numbers, friend?: Friend_Numbers) {
  return ROWS.flatMap(({ id, format }) => {
    const [mine, theirs] = [own[id], friend?.[id]];
    if (mine === undefined || (friend && theirs === undefined)) return [];
    const label = t(`story.friend_${id}_label`);
    return [{ id, label, mine: format(mine), theirs: theirs === undefined ? "" : format(theirs) }];
  });
}

/** After the "#", which browsers never send to a server, and readable, so everybody can see what a link says. */
export function create_friend_hash(numbers: Friend_Numbers) {
  const entries = Object.entries(numbers).flatMap(([key, value]) =>
    value === undefined ? [] : [[key, String(value)]],
  );
  return `${FRIEND_HASH}${new URLSearchParams(entries).toString()}`;
}

/** undefined when the hash is for something else, null when the link is damaged. */
export function read_friend_hash(hash: string): Friend_Numbers | null | undefined {
  if (!hash.startsWith(FRIEND_HASH)) return undefined;
  const entries = Object.fromEntries(new URLSearchParams(hash.slice(FRIEND_HASH.length)));
  return Friend_Numbers_Schema.safeParse(entries).data ?? null;
}
