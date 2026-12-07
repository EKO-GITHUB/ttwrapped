import { z } from "zod";
import { format_count, pluralize } from "@/lib/format";
import { CHARACTERS, Character_Id } from "@/stores/story/characters";
import { format_age, format_minutes, format_ratio, round_minutes } from "@/stores/story/number_text";
import { SCROLL_TITLES, Title_Id, get_scroll_title } from "@/stores/story/scroll_title";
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
  title: z.enum(Object.keys(SCROLL_TITLES) as [Title_Id, ...Title_Id[]]).optional(),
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

const ROWS: { key: Number_Key; label: string; format: (value: number) => string }[] = [
  { key: "videos", label: "Videos on a day with TikTok", format: format_count },
  { key: "minutes", label: "Time on such a day, estimated", format: (minutes) => `about ${format_minutes(minutes)}` },
  { key: "days", label: "Days with TikTok", format: (days) => `${days} of every 100` },
  { key: "hearts", label: "Videos that got a heart", format: format_ratio },
  { key: "age", label: "A typical video was", format: (hours) => format_age(hours * HOUR) },
  { key: "seconds", label: "Half the feed was gone within", format: (value) => pluralize(value, "second", "seconds") },
];

export function get_friend_numbers(stats: Story_Stats, character: Character_Id, has_how_much: boolean): Friend_Numbers {
  const { watch, likes, period } = stats;
  const numbers: Friend_Numbers = {
    character,
    title: get_scroll_title(stats)?.id,
    videos: watch ? Math.round(watch.count / watch.days_opened) : undefined,
    minutes: watch ? round_minutes(watch.minutes_per_day) : undefined,
    days: watch ? Math.round((100 * watch.days_opened) / period.days) : undefined,
    hearts: likes?.ratio ? Math.round(likes.ratio * 10) / 10 : undefined,
    age: watch && watch.age.dated > 0 ? Math.round(watch.age.median / HOUR) : undefined,
    seconds: watch?.seconds_per_video ? Math.max(1, Math.ceil(watch.seconds_per_video)) : undefined,
  };
  if (!has_how_much) for (const key of HOW_MUCH) delete numbers[key];
  return numbers;
}

/** Only what somebody has and, with `friend`, what both have. */
export function list_numbers(own: Friend_Numbers, friend?: Friend_Numbers) {
  return ROWS.flatMap(({ key, label, format }) => {
    const [mine, theirs] = [own[key], friend?.[key]];
    if (mine === undefined || (friend && theirs === undefined)) return [];
    return [{ label, mine: format(mine), theirs: theirs === undefined ? "" : format(theirs) }];
  });
}

/** After the "#", which browsers never send to a server, and readable, so everybody can see what a link says. */
export function create_friend_link(site: string, numbers: Friend_Numbers) {
  const entries = Object.entries(numbers).flatMap(([key, value]) =>
    value === undefined ? [] : [[key, String(value)]],
  );
  return `${site}/${FRIEND_HASH}${new URLSearchParams(entries).toString()}`;
}

/** undefined when the hash is for something else, null when the link is damaged. */
export function read_friend_hash(hash: string): Friend_Numbers | null | undefined {
  if (!hash.startsWith(FRIEND_HASH)) return undefined;
  const entries = Object.fromEntries(new URLSearchParams(hash.slice(FRIEND_HASH.length)));
  return Friend_Numbers_Schema.safeParse(entries).data ?? null;
}
