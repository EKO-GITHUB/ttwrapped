import assert from "node:assert/strict";
import type { create_random } from "@/demo_data_generator/create_random";
import { format_timestamp } from "@/demo_data_generator/format_timestamp";
import { Habit_Counts, MIN_PEOPLE } from "@/lib/habit_counts/scales";
import { generate_slides } from "@/stores/generate_slides";
import { Slide_Id } from "@/stores/slide_sources";
import { calculate_story_stats } from "@/stores/story/calculate_story_stats";
import {
  Card_Kind,
  get_card_description,
  get_card_fact,
  get_card_fact_ids,
  get_default_card_facts,
  get_image_footer,
} from "@/stores/story/card_facts";
import { Character_Id, get_character_copy, get_characters } from "@/stores/story/characters";
import { HABIT_TOTALS } from "@/stores/story/compare_habits";
import { round_minutes } from "@/stores/story/number_text";
import { get_scroll_title } from "@/stores/story/scroll_title";
import { get_private_texts, get_slide_copy } from "@/stores/story/slide_copy";
import { Guess, Slide_Copy, Voice } from "@/stores/story/story_types";
import { validate_sections } from "@/stores/validate_sections";

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** When every made-up person opens their file, unless a test says otherwise. */
export const NOW = at(2026, 12, 4, 12);

export type Video = { time: number; link: string };
type Message = { time: number; from: string; content: string };

/** What a made-up person's file has. A part that isn't given isn't in the file. */
export type Person = {
  username?: string;
  views?: Video[];
  likes?: Video[];
  saves?: (number | Video)[];
  /** With `by`, the way TikTok has for it, like "whatsapp". */
  shares?: (number | { time: number; by: string })[];
  posts?: number[];
  searches?: { time: number; term: string }[];
  /** `on` is whose video the comment is on. */
  comments?: { time: number; text: string; on?: string }[];
  chats?: Record<string, Message[]>;
};

/** A local clock time, so "8 PM" is 8 PM in every time zone the tests run in. Months count from 1. */
export function at(year: number, month: number, day: number, hour = 0, minute = 0, second = 0) {
  return new Date(year, month - 1, day, hour, minute, second).getTime();
}

export function times<T>(count: number, create: (index: number) => T): T[] {
  return Array.from({ length: count }, (_, index) => create(index));
}

let created_videos = 0;

/** A link to a video nobody else has, whose number says when it was uploaded. */
export function create_link(uploaded_at: number) {
  created_videos += 1;
  const id = BigInt(Math.floor(uploaded_at / SECOND)) * BigInt(2 ** 32) + BigInt(created_videos);
  return `https://www.tiktokv.com/share/video/${id}/`;
}

type Scrolling = {
  /** The last day, as [year, month, day]. */
  until?: [number, number, number];
  days?: number;
  per_day?: number;
  hour?: number;
  /** Seconds from one video to the next. */
  seconds?: number;
  /** How long before it came up each video was uploaded. */
  age?: number;
};

/** The same number of different videos on each of some days in a row. */
export function scroll(options: Scrolling = {}): Video[] {
  const { until = [2026, 12, 3], days = 30, per_day = 10, hour = 20, seconds = 8, age = 5 * DAY } = options;
  const [year, month, last_day] = until;
  return times(days * per_day, (index) => {
    const day = last_day - days + 1 + Math.floor(index / per_day);
    const time = at(year, month, day, hour, 0, (index % per_day) * seconds);
    return { time, link: create_link(time - age) };
  });
}

/** One video that came up again on each of these days of November 2026. */
export function repeat(link: string, days: number[], hour = 20): Video[] {
  return days.map((day) => ({ time: at(2026, 11, day, hour, 30), link }));
}

/** A heart for the first `count` videos, some seconds after each came up. */
export function like(videos: Video[], count: number, seconds = 5): Video[] {
  return videos.slice(0, count).map(({ time, link }) => ({ time: time + seconds * SECOND, link }));
}

/** A chat in which both sides write in turns, `videos` of them links, the friend's first. */
export function chat(friend: string, me: string, options: { messages: number; videos?: number; from?: number }) {
  const { messages, videos = 0, from = at(2026, 12, 1, 18) } = options;
  return times(messages, (index) => ({
    time: from + index * MINUTE,
    from: index % 2 === 0 ? friend : me,
    content: index < videos ? create_link(from - DAY) : "ok",
  }));
}

/** The file as TikTok writes it. */
export function create_export(person: Person) {
  const { username, views, likes, saves, shares, posts, searches, comments, chats } = person;
  const list_videos = (list: (number | Video)[]) =>
    list.map((item) => {
      const { time, link } = typeof item === "number" ? { time: item, link: "" } : item;
      return { Date: format_timestamp(time), Link: link };
    });

  const parts = {
    "Your Activity": {
      "Watch History": views && { VideoList: list_videos(views) },
      "Like List": likes && {
        ItemFavoriteList: likes.map(({ time, link }) => ({ date: format_timestamp(time), link })),
      },
      "Favorite Videos": saves && { FavoriteVideoList: list_videos(saves) },
      "Share History": shares && {
        ShareHistoryList: shares.map((share) => {
          const { time, by } = typeof share === "number" ? { time: share, by: undefined } : share;
          return { Date: format_timestamp(time), Link: "", Method: by, SharedContent: by && "video" };
        }),
      },
      Searches: searches && {
        SearchList: searches.map(({ time, term }) => ({ Date: format_timestamp(time), SearchTerm: term })),
      },
    },
    Comment: {
      Comments: comments && {
        CommentsList: comments.map(({ time, text, on }) => ({
          date: format_timestamp(time),
          comment: text,
          originalPostUrl: on && `https://www.tiktok.com/@${on}/video/7646179094220011210`,
        })),
      },
    },
    "Direct Message": {
      "Direct Messages": chats && {
        ChatHistory: Object.fromEntries(
          Object.entries(chats).map(([friend, messages]) => [
            `Chat History with ${friend}:`,
            messages.map(({ time, from, content }) => ({ Date: format_timestamp(time), From: from, Content: content })),
          ]),
        ),
      },
    },
    Post: { Posts: posts && { VideoList: list_videos(posts) } },
    Profile: { "Profile Info": username !== undefined && { ProfileMap: { userName: username } } },
  };
  return JSON.parse(JSON.stringify(parts)) as Record<string, Record<string, unknown>>;
}

/** Someone with odd amounts of some things: none, one, many, all at once, very old, without links. */
export function invent_person(random: ReturnType<typeof create_random>): Person {
  const pick = <T>(...options: T[]) => random.pick(options)!;
  const maybe = <T>(create: () => T) => (random.next() < 0.25 ? undefined : create());

  const days = pick(1, 2, 3, 7, 30, 62, 63, 180, 400);
  const seconds = pick(0, 1, 5, 20, 150, 400, 700);
  const age = pick(0, HOUR, 20 * HOUR, 3 * DAY, 40 * DAY, 1500 * DAY);
  const per_day = Math.ceil(pick(1, 12, 20, 99, 100, 300, 2000) / days);
  const days_off = pick(0, 0, 0.1, 0.6);
  const is_day_off = times(days, () => random.next() < days_off);
  const views = [
    ...scroll({ days, per_day, hour: pick(1, 5, 12, 20, 23), seconds, age }).filter(
      (_, index) => !is_day_off[Math.floor(index / per_day)],
    ),
    ...repeat(create_link(at(2026, 10, 1)), pick([20], [20, 22, 23], [1, 2, 3, 4])),
  ];
  const moments = () => times(pick(0, 1, 3, 5, 10, 20, 50, 400), () => random.pick(views)!.time + 3 * SECOND);
  const hearts = pick(0.001, 0.02, 0.3, 1);

  return {
    username: maybe(() => pick("mia.k", "")),
    views: random.next() < 0.8 ? views : undefined,
    likes: like(views, Math.ceil(views.length * hearts), pick(0, 1, 9)),
    saves: maybe(moments),
    shares: maybe(() => {
      const way = pick("chat_head", "whatsapp", "copy", "sms", "email");
      const has_others = random.next() < 0.5;
      return moments().map((time) => ({ time, by: has_others ? pick(way, way, "telegram") : way }));
    }),
    posts: maybe(moments),
    searches: maybe(() => moments().map((time) => ({ time, term: pick("pasta", "Pasta ", "") }))),
    comments: maybe(() =>
      moments().map((time) => ({
        time,
        text: pick("ok", "💀", "❤️", "🇩🇪 👍🏽", ""),
        on: pick("some.one", "mia.k", undefined),
      })),
    ),
    chats: maybe(() =>
      Object.fromEntries(
        times(pick(0, 1, 3), (index) => [
          `friend${index}`,
          moments().map((time) => ({
            time,
            from: pick(`friend${index}`, "mia.k"),
            content: random.next() < 0.3 ? create_link(time) : "ok",
          })),
        ]),
      ),
    ),
  };
}

export function read_stats(person: Person, now = NOW) {
  return calculate_story_stats(validate_sections(create_export(person)), now);
}

/** Everything the app would tell this person. */
export function tell_story(person: Person, now = NOW) {
  return tell_story_of(create_export(person), now);
}

export function tell_story_of(file: unknown, now = NOW) {
  const sections = validate_sections(file);
  const stats = calculate_story_stats(sections, now);
  assert.ok(stats, "the file has no story");
  const slides = generate_slides(sections.schema_issues, stats);
  const characters = get_characters(stats);

  const copy = (id: Slide_Id, voice: Voice = "you", guess: Guess = null, character = characters[0]!) =>
    get_slide_copy(id, stats, { voice, guess, characters, character });

  const card = (kind: Card_Kind, character: Character_Id, fact_ids = get_default_card_facts(kind, stats, slides)) => {
    const facts = fact_ids.flatMap((id) => get_card_fact(id, stats, slides) ?? []);
    const { name, line, fact } = get_character_copy(character, stats, "me");
    const footer = get_image_footer(stats, false);
    const shows_fact = kind === "with_totals";
    const scroll_title = get_scroll_title(stats);
    const description = get_card_description(scroll_title, { name, line, fact }, facts, shows_fact, footer);
    const strings = [name, line, ...(shows_fact ? [fact] : []), ...facts.flatMap(Object.values), footer, description];
    return [...(scroll_title ? [scroll_title.title, ...scroll_title.habits] : []), ...strings].map(tidy);
  };

  /** Every string of the slides, with each character and some guesses. */
  const slide_strings = (voice: Voice) => {
    const guesses: Partial<Record<Slide_Id, Guess[]>> = {
      time: [null, 5, 30, round_minutes(stats.watch?.minutes_per_day ?? 0)],
      likes: [null, 10 / 3, 22, 1500, stats.likes?.ratio ?? null],
    };
    return slides.flatMap((id) => {
      if (id === "character") return characters.flatMap((character) => get_strings(copy(id, voice, null, character)));
      return (guesses[id] ?? [null]).flatMap((guess) => get_strings(copy(id, voice, guess)));
    });
  };

  /** Every string that can end up on a card of this kind, or in its description. */
  const card_strings = (kind: Card_Kind) => [
    ...characters.flatMap((character) => card(kind, character)),
    ...characters.flatMap((character) => card(kind, character, get_card_fact_ids(kind, stats, slides))),
  ];

  return {
    stats,
    slides,
    characters,
    copy,
    /** What the slide says, as one text. */
    say: (...parameters: Parameters<typeof copy>) => read_as_text(copy(...parameters)),
    /** What the slide adds once the person asks for it. */
    uncover: (id: Slide_Id) => get_private_texts(id, stats).map(tidy),
    slide_strings,
    card_strings,
    all_strings: () => [
      ...slide_strings("you"),
      ...slide_strings("me"),
      ...card_strings("with_totals"),
      ...card_strings("without_totals"),
    ],
  };
}

/** Kicker, headline, sentences and the text below the picture, in reading order. */
export function read_as_text({ kicker, headline, sentences, below }: Slide_Copy) {
  return tidy([kicker, headline, ...sentences, ...(below ?? [])].filter(Boolean).join(" "));
}

export function get_strings(copy: Slide_Copy): string[] {
  const { kicker, headline, sentences, below, note, labels, actions, read_aloud } = copy;
  return [kicker, headline, ...sentences, ...(below ?? []), note, ...(labels ?? []), read_aloud]
    .concat(actions?.open, actions?.others, Object.values(actions?.private ?? {}))
    .flatMap((text) => (text === undefined ? [] : [tidy(text)]));
}

/** Runs `tell` for a visitor whose browser writes 8 PM as "8 PM" (en-US) or "20:00" (en-GB). */
export function with_locale<T>(locale: "en-US" | "en-GB", tell: () => T): T {
  const original = Intl.DateTimeFormat;
  Intl.DateTimeFormat = new Proxy(original, {
    construct: (target, [locales, options]) => new target(locales ?? locale, options),
  });
  try {
    return tell();
  } finally {
    Intl.DateTimeFormat = original;
  }
}

/** Runs `tell` as if these people had shared their habits. */
export function with_habit_counts<T>(counts: Habit_Counts | null, tell: () => T): T {
  const original = { ...HABIT_TOTALS };
  Object.assign(HABIT_TOTALS, { people: counts ? MIN_PEOPLE : 0, counts });
  try {
    return tell();
  } finally {
    Object.assign(HABIT_TOTALS, original);
  }
}

/** Spaces that only keep a line together are like any other. */
export function tidy(text: string) {
  return text.replace(/[\u00A0\u202F]/g, " ");
}
