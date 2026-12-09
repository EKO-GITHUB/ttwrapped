import { Share_Way } from "@/stores/share_ways";

export type Video_Link = { time: number; link: string };

/** Days are story days (5 AM to 5 AM, local time), counted from 1970-01-01. */
export type Story_Period = { start_day: number; end_day: number; days: number; source: "watch" | "other" };

export type Story_Bucket = { start_day: number; count: number };

export type Watch_Facts = {
  count: number;
  /** Each video once, however often it came up. */
  different: number;
  days_opened: number;
  /** Entries from 5 to 11 AM, 11 AM to 5 PM, 5 to 11 PM and 11 PM to 5 AM. */
  day_parts: [number, number, number, number];
  /** The same as whole parts of `window_count`: 100, or every video when there are fewer. */
  part_windows: number[];
  window_count: number;
  /** The windows shared out to the hours from midnight on, so that each part's hours add up to its windows. */
  windows: number[];
  winner: number | null;
  minutes_per_day: number;
  total_hours: number;
  seconds_per_video: number | null;
  /** Entries on each day of the period. */
  per_day: number[];
  /** The latest one when there were several as long. */
  longest_run: { first_day: number; days: number; times: number };
  /** The hour of the clock with the most entries, unless two are level. */
  peak_hour: number | null;
  /** 0 is Monday. `top` had clearly more entries than any other, `never` is the only one without any. */
  weekdays: { top: number | null; never: number | null };
  /** From the first to the last video without a break between them. */
  longest_sitting: { start: number; minutes: number };
  /** `day` is the first of the month. Null for short periods and when two months are level. */
  top_month: { day: number; count: number } | null;
  /** The calendar month with the fewest videos, out of those the period covers completely. */
  quiet_month: { day: number; count: number } | null;
  /** The video with the latest time on the clock, counting from 5 AM. */
  latest_night: number | null;
  /** Days that went on between midnight and 5 AM. */
  nights: number;
  busiest_day: { day: number; times: number[]; first_link: string; is_tied: boolean };
  /** The liked or saved video that came up on the most different days. */
  comeback: { link: string; is_liked: boolean; days: number; first: number; last: number } | null;
  age: {
    dated: number;
    share_dated: number;
    median: number;
    /** Under a day, up to a week, up to a month, up to a year, older. */
    layers: number[];
    oldest: Video_Link | null;
  };
};

export type Like_Facts = {
  count: number;
  /** Different videos for each like. */
  ratio: number | null;
  seconds: number | null;
  oldest: Video_Link | null;
  /** The calendar year with clearly the most likes in the whole file, when there are several years to compare. */
  best_year: { year: number; count: number } | null;
};

export type Comment_Facts = {
  count: number;
  with_emoji: number;
  emoji: { glyph: string; comments: number; last: number }[];
  /** Characters in each of the latest ones, oldest first. */
  latest_lengths: number[];
  /** The oldest one in the file, also from before the period. */
  oldest: { time: number; text: string } | null;
  /** Written word for word more than once. */
  repeated: { text: string; count: number } | null;
  /** Whose videos got the most comments. Only newer exports say whose video a comment is on. */
  creator: { username: string; comments: number } | null;
};

/** A sentence that is only shown to people who asked, cut around the words it is about: a name or what they wrote. */
export type Private_Sentence = { before: string; words: string; after: string };

export type Search_Facts = {
  count: number;
  top: { term: string; days: number }[];
  first: string | null;
  latest: string | null;
};

export type Chat_Facts = {
  chats: number;
  chats_with_videos: number;
  messages: number;
  videos_received: number;
  videos_sent: number;
  /** The day with the most videos sent, when there is only one. */
  most_sent: { day: number; count: number } | null;
  top: { username: string; messages: number } | null;
};

/** Videos sent on with another app. What went to TikTok chats is in `Chat_Facts` already. */
export type Outside_Shares = { count: number; top: { way: Share_Way; count: number } | null };

/** Everything the story shows. `null` means the export doesn't have it, which is not the same as 0. */
export type Story_Stats = {
  period: Story_Period;
  username: string | null;
  /** `most` is the highest `count`; `busiest` is null when several have it. */
  buckets: { unit: "day" | "week"; items: Story_Bucket[]; most: number; busiest: number | null };
  watch: Watch_Facts | null;
  likes: Like_Facts | null;
  comments: Comment_Facts | null;
  searches: Search_Facts | null;
  chats: Chat_Facts | null;
  saves: number | null;
  /** Both sides of the share rate: TikTok's share history goes back 180 days at most. */
  shares: { count: number; videos: number; start_day: number; outside: Outside_Shares } | null;
  posts: number | null;
};

/** The slides that ask before they tell. */
export type Question_Id = "time" | "likes";

/** Minutes a day, or the n of "1 in n" videos that got a like. "shown" when the person skipped the question. */
export type Guess = number | "shown" | null;

export type Slide_Question_Copy = {
  kicker: string;
  question: string;
  options: { guess: number; label: string }[];
  skip: string;
};

export type Voice = "you" | "me";

/**
 * Everything a slide says, as data, so the slide, its image, its time on screen, screen readers and the tests all use
 * the same strings. Kicker, headline and the first sentence often read as one sentence. `labels` are written into the picture; `actions` are the slide's buttons and links.
 */
export type Slide_Copy = {
  kicker?: string;
  headline: string;
  sentences: string[];
  below?: string[];
  note?: string;
  labels?: string[];
  actions?: { open?: string; private?: { show: string; keep: string; hide: string }; others?: string };
  read_aloud: string;
};

/** `habits` are the two it stands for, strongest first. */
/** `habits` are those of its two habits that stand out, `reason` says so in a sentence. */
export type Scroll_Title_Copy = { title: string; habits: string[]; reason: string };

export type Character_Copy = { name: string; fact: string; line: string };

/** `described` says the same in one sentence, for people who can't see the card. */
export type Card_Fact = { value: string; label: string; described: string };
