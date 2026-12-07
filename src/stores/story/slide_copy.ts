import { does_clock_have_12_hours, format_count, pluralize } from "@/lib/format";
import { Slide_Id } from "@/stores/slide_sources";
import { DAY, get_story_day } from "@/stores/story/calculate_story_stats";
import { CHARACTERS, Character_Id, get_character_copy } from "@/stores/story/characters";
import { describe_bars } from "@/stores/story/compare_habits";
import {
  format_age,
  format_minutes,
  format_ratio,
  get_block_unit,
  get_landmark,
  get_pile_unit,
  get_tenths,
  get_tile_unit,
  round_hours,
  round_minutes,
  round_ratio,
} from "@/stores/story/number_text";
import { get_habits, get_scroll_title } from "@/stores/story/scroll_title";
import {
  DAY_PART_NAMES,
  format_clock,
  format_day,
  format_hour_span,
  format_moment,
  format_part_span,
  format_start,
  format_story_period,
  format_weekday,
  get_months,
  possessive,
  subject,
  with_year,
} from "@/stores/story/story_text";
import {
  Chat_Facts,
  Comment_Facts,
  Slide_Copy,
  Story_Stats,
  Time_Guess,
  Voice,
  Watch_Facts,
} from "@/stores/story/story_types";
import { describe_study_place, get_study_place } from "@/stores/story/usage_study";

export type Copy_Options = { voice: Voice; guess: Time_Guess; characters: Character_Id[]; character: Character_Id };

type Write_Slide = (stats: Story_Stats, options: Copy_Options) => Slide_Copy;

const SHORT_STORY_VIDEOS = 300;
const SHORT_STORY_DAYS = 14;
const MIN_CHAT_VIDEOS = 20;

const MIN_OUTSIDE_SHARES = 10;
const MIN_SITTING = 30;
/** Out of 100 videos. Below this, the peak isn't much of one. */
const MIN_PEAK = 8;

const DAYS_IN_YEAR = 365;
const FOSSIL_DAYS = 2 * DAYS_IN_YEAR;
const MIN_DAYS_BEFORE = 30;
const MIN_SENT_IN_A_DAY = 5;
/** Out of the top month's videos. With more, no month was quiet. */
const QUIET_MONTH = 0.75;
const MAX_QUOTE_LENGTH = 60;
const MAX_COMMENT_FACTS = 2;

const MANY_SEARCH_DAYS = 5;

const DAY_PART_REMARKS = [
  "The early bird gets the videos.",
  "Somewhere between lunch and dinner.",
  "Prime time, then.",
  "The feed never sleeps.",
];

const FULL_DATE = { month: "long", day: "numeric", year: "numeric" } as const;

/**
 * Everything the slides and their images say. Entries of a watch history are videos that were shown, so they "came up"
 * and were never "watched", and they aren't "your videos", which on TikTok are the ones somebody posted.
 */
export function get_slide_copy(id: Slide_Id, stats: Story_Stats, options: Copy_Options): Slide_Copy {
  const copy = WRITERS[id](stats, options);
  return keep_units_together(options.voice === "me" ? { ...copy, actions: undefined } : copy);
}

export const TIME_QUESTION = {
  kicker: "Take a guess",
  question: "How long are you on TikTok, on a day you open it?",
  skip: "Just show me",
  format_option: (minutes: number) => `About ${format_minutes(minutes)}`.replaceAll(" ", "\u00A0"),
};

export function is_short_story({ count, days_opened }: Watch_Facts) {
  return count < SHORT_STORY_VIDEOS || days_opened < SHORT_STORY_DAYS;
}

/** Friends only hear about the oldest video when its age is something to tell. */
export function is_oldest_told(time: number, period: Story_Stats["period"], voice: Voice) {
  return voice === "you" || get_story_day(time) < period.start_day - DAYS_IN_YEAR;
}

/** Enough to say which one is the favorite. */
export function has_favorite_emoji({ count, with_emoji, emoji }: Comment_Facts) {
  return (emoji[0]?.comments ?? 0) >= 5 && with_emoji >= 0.05 * count;
}

/**
 * At most two. People are often surprised by what they wrote years ago, but the oldest comment of the period itself would
 * only be another date.
 */
export function get_comment_facts({ creator, oldest, repeated }: Comment_Facts, period: Story_Stats["period"]) {
  const facts: string[] = [];
  if (creator) facts.push(`You commented on @${creator.username} the most, ${format_count(creator.comments)} times.`);
  if (oldest && is_from_before(oldest.time, period)) {
    facts.push(`Your oldest comment, from ${format_moment(oldest.time, FULL_DATE)}: “${shorten(oldest.text)}”`);
  }
  if (repeated) facts.push(`You wrote “${shorten(repeated.text)}” ${format_count(repeated.count)} times.`);
  return facts.slice(0, MAX_COMMENT_FACTS);
}

export function get_search_ends_sentence({ searches }: Story_Stats) {
  const { first = null, latest = null } = searches ?? {};
  if (!first || !latest || first === latest) return null;
  return `The first in this time was “${shorten(first)}”, the latest “${shorten(latest)}”.`;
}

export function get_top_chat_sentence({ chats }: Story_Stats) {
  const top = chats?.top;
  return top
    ? { before: "Your top chat: ", username: top.username, after: `, ${format_count(top.messages)} messages.` }
    : null;
}

/** Messages when hardly any videos were sent; two piles only when neither side would look bad. */
export function get_chat_view({ videos_received, videos_sent, messages }: Chat_Facts) {
  const videos = videos_received + videos_sent;
  const has_videos = videos >= MIN_CHAT_VIDEOS;
  const larger = Math.max(videos_received, videos_sent);
  const is_split = has_videos && Math.min(videos_received, videos_sent) * 2 >= larger;
  const count = has_videos ? videos : messages;
  return { has_videos, is_split, count, unit: get_pile_unit(is_split ? larger : count) };
}

/** What the slide shows once the person chose to see it. */
export function get_private_texts(id: Slide_Id, stats: Story_Stats): string[] {
  if (id === "comments") return stats.comments ? get_comment_facts(stats.comments, stats.period) : [];
  if (id === "searches")
    return [...(stats.searches?.top.map(({ term }) => term) ?? []), get_search_ends_sentence(stats) ?? ""];
  const chat = id === "chats" ? get_top_chat_sentence(stats) : null;
  return chat ? [`${chat.before}${chat.username}${chat.after}`] : [];
}

/** The words on screen, for the time a slide stays. Notes explain the drawing and aren't counted. */
export function count_words({ kicker, headline, sentences, below }: Slide_Copy, more: string[] = []) {
  return [kicker, headline, ...sentences, ...(below ?? []), ...more].filter(Boolean).join(" ").split(/\s+/).length;
}

const WRITERS: Record<Slide_Id, Write_Slide> = {
  cover: (stats, { voice }) => {
    const { buckets, period, username, watch } = stats;
    const dates = format_story_period(stats);
    const busiest = buckets.busiest === null ? undefined : buckets.items[buckets.busiest];
    const busiest_date = busiest && format_day(busiest.start_day, { month: "long", day: "numeric" });
    const has_busiest = busiest !== undefined && buckets.items.length > 1;
    const is_mine = voice === "me";

    const sentences = [dates];
    if (!is_mine && !watch) sentences.push("This one goes without your watch history.");
    if (!is_mine && watch && is_short_story(watch)) {
      const size = `${pluralize(watch.count, "video", "videos")} on ${pluralize(watch.days_opened, "day", "days")}`;
      sentences.push(`This file has ${size}, so this is a short one.`);
    }

    const streamer = `One streamer is one ${buckets.unit}`;
    const red = is_mine
      ? " Red was my busiest."
      : ` Red was your busiest, ${buckets.unit === "week" ? "from " : ""}${busiest_date}.`;
    return {
      kicker: is_mine || !username ? undefined : `@${username}`,
      headline: is_mine ? "Me, on TikTok" : "You, on TikTok",
      sentences,
      note:
        period.source === "other"
          ? `${streamer} of likes, saves, comments and messages.`
          : `${streamer}.${has_busiest ? red : ""}`,
      read_aloud:
        `${is_mine ? "My" : "Your"} TikTok story, ${dates}.` +
        (has_busiest
          ? ` The busiest ${buckets.unit} ${buckets.unit === "week" ? "began on" : "was"} ${busiest_date}.`
          : ""),
    };
  },

  feed: with_watch((watch, stats, { voice, characters }) => {
    const count = format_count(watch.count);
    const landmark = get_landmark(watch.count).text;
    const seconds = watch.seconds_per_video === null ? null : Math.max(1, Math.ceil(watch.seconds_per_video));
    const is_pace_told_later = characters[0] !== undefined && CHARACTERS[characters[0]].axis === "pace";
    const start = format_start(stats);
    return {
      kicker: `Since ${start}`,
      headline: count,
      sentences: [`videos came up in ${possessive(voice)} feed.`],
      below: [
        `Stacked up, one phone screen each, they're as tall as ${landmark}.`,
        ...(voice === "you" && seconds !== null && !is_pace_told_later
          ? [`Half of them were gone within ${pluralize(seconds, "second", "seconds")}.`]
          : []),
      ],
      note: `One block is ${format_count(get_block_unit(watch.count))} videos.`,
      read_aloud: `${count} videos came up in ${possessive(voice)} feed since ${start}. Stacked up, they're as tall as ${landmark}.`,
    };
  }),

  age: with_watch(({ age }, { period }, { voice }) => {
    const is_mine = voice === "me";
    const typical = format_age(age.median);
    const oldest = age.oldest && format_moment(age.oldest.time, is_mine ? { year: "numeric" } : FULL_DATE);
    const whom = is_mine ? "me" : "you";
    const says_something = age.oldest !== null && is_oldest_told(age.oldest.time, period, voice);
    const is_fossil = age.oldest !== null && period.end_day - age.oldest.time / DAY > FOSSIL_DAYS;
    return {
      kicker: `A typical video in ${possessive(voice)} feed was`,
      headline: typical,
      sentences: [`when it reached ${whom}.`],
      below: says_something
        ? [`The oldest one ${is_mine ? "I" : "you"} stayed on is ${is_fossil ? "a fossil " : ""}from ${oldest}.`]
        : undefined,
      labels: ["under a day", "up to a week", "up to a month", "up to a year", "older"],
      actions: age.oldest ? { open: "Watch it on TikTok" } : undefined,
      read_aloud:
        `Videos in ${possessive(voice)} feed were typically ${typical}.` +
        (says_something ? ` The oldest one ${is_mine ? "I" : "you"} stayed on is from ${oldest}.` : ""),
    };
  }),

  comments: (stats, { voice }) => {
    const { comments, period, watch } = stats;
    if (!comments) return { headline: "", sentences: [], read_aloud: "" };
    const has_facts = get_comment_facts(comments, period).length > 0;
    const actions = has_facts
      ? { private: { show: "Show what I wrote", keep: "Keep covered", hide: "Cover it" } }
      : undefined;
    if (!has_favorite_emoji(comments)) {
      const left = pluralize(comments.count, "comment", "comments");
      const ratio = watch ? watch.different / comments.count : 0;
      const rate = ratio >= 2 ? ` One for every ${format_count(round_ratio(ratio))} videos.` : "";
      return {
        kicker: `${subject(voice)} left`,
        headline: left,
        sentences: [`since ${format_start(stats)}.${rate}`],
        actions,
        note: `The latest ${comments.latest_lengths.length}, by length.`,
        read_aloud: `${subject(voice)} left ${left} since ${format_start(stats)}.${rate}`,
      };
    }

    const [first, second] = comments.emoji;
    const count = format_count(comments.count);
    const in_comments = pluralize(first?.comments ?? 0, "comment", "comments");
    const runner_up =
      voice === "you" && second ? ` ${second.glyph} came second, in ${format_count(second.comments)}.` : "";
    const whose = voice === "me" ? "My" : "Your";
    return {
      kicker: `${whose} most used emoji, ${first?.glyph}, is in`,
      headline: in_comments,
      sentences: [`out of ${count} since ${format_start(stats)}.${runner_up}`],
      actions,
      read_aloud: `${whose} most used emoji is ${first?.glyph}, in ${format_count(first?.comments ?? 0)} of ${count} comments.`,
    };
  },

  time: with_watch((watch, { period }, { voice, guess }) => {
    const minutes = round_minutes(watch.minutes_per_day);
    const per_day = format_minutes(minutes);
    const total = pluralize(round_hours(watch.total_hours), "hour", "hours");
    const sentences = ["went to videos."];
    if (voice === "you" && typeof guess === "number") {
      sentences[0] += guess === minutes ? " Just what you said." : ` You said ${format_minutes(guess)}.`;
    }
    sentences.push(`That's about ${total} in all.`);
    const sitting = Math.floor(watch.longest_sitting.minutes);
    if (voice === "you" && sitting >= MIN_SITTING) {
      const date = format_date(get_story_day(watch.longest_sitting.start), period);
      sentences.push(`The longest sitting was ${format_minutes(sitting)}, on ${date}.`);
    }
    return {
      kicker: "On a day with TikTok, about",
      headline: per_day,
      sentences,
      note: "Estimated from the gaps between videos.",
      read_aloud: `On a day with TikTok, about ${per_day} went to videos. That's about ${total} in all, estimated.`,
    };
  }),

  searches: (stats, { voice }) => {
    const { searches } = stats;
    const count = searches?.count ?? 0;
    const top = searches?.top ?? [];
    const most_days = top[0]?.days ?? 0;
    const is_tied = top[1]?.days === most_days;
    const remark = most_days >= MANY_SEARCH_DAYS && !is_tied ? " It must be important." : "";
    const which = is_tied ? "Some searches" : "One search";
    const returning = `since ${format_start(stats)}. ${which} came back on ${most_days} different days.${remark}`;
    const is_mine = voice === "me";
    return {
      kicker: `${subject(voice)} searched TikTok`,
      headline: pluralize(count, "time", "times"),
      sentences: [is_mine ? "No, you can't see for what." : returning],
      note: is_mine ? undefined : "The longer the bar, the more days.",
      labels: top.map(({ days }) => pluralize(days, "day", "days")),
      actions: { private: { show: "Show my searches", keep: "Keep covered", hide: "Cover them" } },
      read_aloud: `${subject(voice)} searched TikTok ${pluralize(count, "time", "times")}${is_mine ? "." : ` ${returning}`}`,
    };
  },

  likes: (stats, { voice }) => {
    const { likes } = stats;
    const count = likes?.count ?? 0;
    const ratio = likes?.ratio ?? null;
    const oldest = likes?.oldest && is_from_before(likes.oldest.time, stats.period) ? likes.oldest : null;
    const below =
      oldest && voice === "you" ? [`Your oldest heart is from ${format_moment(oldest.time, FULL_DATE)}.`] : undefined;
    const actions = oldest ? { open: "See it on TikTok" } : undefined;

    if (ratio === null) {
      const unit = get_pile_unit(count);
      const hearts = pluralize(count, "heart", "hearts");
      return {
        kicker: `${subject(voice)} gave out`,
        headline: hearts,
        sentences: [`since ${format_start(stats)}.`],
        below,
        note: unit > 1 ? `One tile is ${format_count(unit)} hearts.` : undefined,
        actions,
        read_aloud: `${subject(voice)} gave out ${hearts} since ${format_start(stats)}.`,
      };
    }

    const unit = get_tenths(ratio) === null ? get_tile_unit(round_ratio(ratio)) : 1;
    const seconds = likes?.seconds == null ? null : Math.max(1, Math.round(likes.seconds));
    const delay = seconds === null ? "" : ` A typical heart came after ${pluralize(seconds, "second", "seconds")}.`;
    return {
      kicker: `${subject(voice)} liked`,
      headline: format_ratio(ratio),
      sentences: [`videos. ${get_like_remark(ratio)}${delay}`],
      below,
      note: unit > 1 ? `One tile is ${format_count(unit)} videos.` : undefined,
      actions,
      read_aloud: `${subject(voice)} liked ${format_ratio(ratio)} videos.${delay}`,
    };
  },

  again: with_watch(({ comeback }, { period }, { voice }) => {
    const is_mine = voice === "me";
    const days = pluralize(comeback?.days ?? 0, "day", "days");
    const video = `One video ${is_mine ? "I" : "you"} ${comeback?.is_liked ? "liked" : "saved"}`;
    const [first, last] = [comeback?.first ?? 0, comeback?.last ?? 0].map((time) =>
      format_date(get_story_day(time), period),
    );
    return {
      kicker: `${video} came up on`,
      headline: days,
      sentences: [
        ...(comeback && !is_mine ? [`The first was ${first}, the latest ${last}.`] : []),
        "Some videos never get old.",
      ],
      note: "One card is one day.",
      actions: { open: "Watch it again on TikTok" },
      read_aloud: `${video} came up on ${days}.`,
    };
  }),

  days: with_watch((watch, { period }, { voice }) => {
    const { days_opened, longest_run, top_month, quiet_month } = watch;
    const is_mine = voice === "me";
    const opened = `${format_count(days_opened)} of ${format_count(period.days)}`;
    const run_end = longest_run.first_day + longest_run.days - 1;
    const is_every_day = days_opened === period.days;
    const run_when =
      longest_run.times > 1 ? `${format_count(longest_run.times)} times` : `until ${format_date(run_end, period)}`;
    const run = longest_run.days >= 2 ? ` Your longest run was ${longest_run.days} in a row, ${run_when}.` : "";
    const { top, never } = watch.weekdays;

    const sentences = [is_every_day ? "days. Not one missed." : `days.${is_mine ? "" : run}`];
    if (top_month) {
      const format_month = (day: number) => format_day(day, { month: "long", ...with_year(day, period) });
      const count = is_mine ? "" : `, with ${pluralize(top_month.count, "video", "videos")}`;
      const quietest =
        quiet_month && !is_mine && quiet_month.count <= QUIET_MONTH * top_month.count
          ? ` ${format_month(quiet_month.day)} had ${quiet_month.count > 0 ? `the fewest, ${format_count(quiet_month.count)}` : "none"}.`
          : "";
      sentences.push(`${format_month(top_month.day)} was ${is_mine ? "my" : "your"} month${count}.${quietest}`);
    }
    if (never !== null && !is_mine) sentences.push(`Never on a ${format_weekday(never)}.`);
    else if (top !== null && !is_mine) sentences.push(`No weekday beats ${format_weekday(top)}.`);
    return {
      kicker: `${subject(voice)} ${is_mine ? "was" : "were"} on TikTok on`,
      headline: opened,
      sentences,
      note: `One bar is one day, taller with more videos.${watch.busiest_day.is_tied ? "" : " Red was the busiest."}`,
      labels: get_months(period).map((month) => format_day(month, { month: "short" })),
      read_aloud: `${subject(voice)} ${is_mine ? "was" : "were"} on TikTok on ${opened} ${sentences[0]}`,
    };
  }),

  hours: with_watch((watch, { period }, { voice }) => {
    const { winner, day_parts, part_windows, window_count, windows, peak_hour } = watch;
    const nights = write_nights(watch, period);
    const whose = voice === "me" ? "My" : "Your";
    const has_peak = window_count === 100 && peak_hour !== null && windows[peak_hour]! >= MIN_PEAK;
    const details =
      voice === "you"
        ? [...(has_peak ? [`The busiest hour was ${format_hour_span(peak_hour)}.`] : []), ...(nights ? [nights] : [])]
        : [];
    const shared = {
      kicker: `${whose} TikTok hours`,
      note: `One window is ${window_count < 100 ? "one video" : "1 of every 100 videos"}.`,
      labels: does_clock_have_12_hours() ? ["5 AM", "11 AM", "5 PM", "11 PM"] : ["05:00", "11:00", "17:00", "23:00"],
    };
    if (winner === null) {
      return {
        ...shared,
        headline: "All day long",
        sentences: [
          "No part of the day stands out.",
          ...(details.length < 2 ? ["The sun never sets on this feed."] : []),
          ...details,
        ],
        read_aloud: `No part of the day stands out in ${possessive(voice)} TikTok hours.`,
      };
    }
    const is_rounded_to_all = part_windows[winner] === window_count;
    const part = `${part_windows[winner]} of ${window_count < 100 ? window_count : "every 100"}`;
    const amount = day_parts[winner] === watch.count ? "All" : is_rounded_to_all ? "Nearly all" : part;
    const share = `${amount} videos came up between ${format_part_span(winner)}.`;
    return {
      ...shared,
      headline: DAY_PART_NAMES[winner]!,
      sentences: [share, ...(details.length < 2 ? [DAY_PART_REMARKS[winner]!] : []), ...details],
      read_aloud: `${DAY_PART_NAMES[winner]}: ${share}`,
    };
  }),

  crowd: with_watch((watch, stats, { voice }) => {
    const place = get_study_place(stats) ?? { lowest: 0, highest: 3 };
    const videos = pluralize(Math.round(watch.count / watch.days_opened), "video", "videos");
    const kicker = "On a day with TikTok";
    const average = `came up in ${possessive(voice)} feed on average.`;
    const comparison = describe_study_place(place);
    return {
      kicker,
      headline: videos,
      sentences: [average, comparison],
      note: "One figure is one of them. They don't stand for everybody.",
      labels: ["fewer videos", "more videos", voice === "me" ? "me" : "you"],
      actions: { open: "See the study" },
      read_aloud: `${kicker}, ${videos} ${average} ${comparison}`,
    };
  }),

  day: with_watch(({ busiest_day }, { period }, { voice }) => {
    const { day, times } = busiest_day;
    const is_mine = voice === "me";
    const videos = pluralize(times.length, "video", "videos");
    const [first, last] = [format_clock(times[0] ?? 0), format_clock(times.at(-1) ?? 0)];
    const is_past_midnight = new Date(times.at(-1) ?? 0).getDate() !== new Date(times[0] ?? 0).getDate();
    const span =
      first === last
        ? `all at ${first}`
        : `the first at ${first}, the last at ${last}${is_past_midnight ? " that night" : ""}`;
    const spoken_day = format_day(day, { weekday: "long", month: "long", day: "numeric", ...with_year(day, period) });
    return {
      kicker: `${is_mine ? "My" : "Your"} busiest day`,
      headline: format_day(day, { weekday: "long", month: "short", day: "numeric", ...with_year(day, period) }),
      sentences: is_mine ? [`${videos} came up.`] : [`${videos} came up, ${span}.`, "Remember what was on?"],
      note: "One piece is one video. Long ones stayed longer.",
      actions: { open: "Watch the first one on TikTok" },
      read_aloud: `${is_mine ? "My" : "Your"} busiest day was ${spoken_day}, with ${videos}.`,
    };
  }),

  chats: (stats, { voice }) => {
    const { chats, shares, period } = stats;
    if (!chats) return { headline: "", sentences: [], read_aloud: "" };
    const { has_videos, is_split, count, unit } = get_chat_view(chats);
    const is_mine = voice === "me";
    const what = has_videos ? "videos" : "messages";
    const total = `${format_count(count)} ${what}`;
    const split = `${format_count(chats.videos_received)} to you, ${format_count(chats.videos_sent)} from you`;
    const went_around = is_split
      ? `went around since ${format_start(stats)}: ${split}.`
      : `went around since ${format_start(stats)}, in ${pluralize(has_videos ? chats.chats_with_videos : chats.chats, "chat", "chats")}.`;
    const { most_sent: top_day } = chats;
    const is_day_special = top_day && top_day.count >= MIN_SENT_IN_A_DAY && top_day.count < chats.videos_sent;
    const most_sent = !is_mine && has_videos && is_day_special ? top_day : null;
    const outside = shares?.outside;
    const sent_outside =
      !is_mine && outside?.top && outside.count >= MIN_OUTSIDE_SHARES
        ? [
            `You sent ${pluralize(outside.count, "video", "videos")} outside TikTok${
              outside.top.count === outside.count ? "" : `, ${format_count(outside.top.count)}`
            } ${outside.top.way}.`,
          ]
        : undefined;
    return {
      kicker: `In ${possessive(voice)} chats`,
      headline: total,
      sentences: [
        is_mine ? "went around." : went_around,
        ...(most_sent
          ? [`You sent ${format_count(most_sent.count)} on ${format_date(most_sent.day, period)} alone.`]
          : []),
        ...(has_videos && !sent_outside && !most_sent ? ["Each one a “you have to see this”."] : []),
      ],
      below: sent_outside,
      note: unit > 1 ? `One bubble is ${format_count(unit)} ${what}.` : undefined,
      labels: is_split ? (is_mine ? ["to me", "from me"] : ["to you", "from you"]) : [],
      actions: chats.top
        ? { private: { show: "Show my top chat", keep: "Keep covered", hide: "Cover it" } }
        : undefined,
      read_aloud: `In ${possessive(voice)} chats, ${total} ${is_mine ? "went around." : went_around}`,
    };
  },

  title: (stats, { voice }) => {
    const { title, habits } = get_scroll_title(stats) ?? { title: "", habits: [] };
    const kicker = `${voice === "me" ? "My" : "Your"} scroll title`;
    return {
      kicker,
      headline: title,
      sentences: [`The title for ${habits.join(" and ")}.`],
      note: voice === "you" ? `The two in color make the title. ${describe_bars()}` : undefined,
      labels: get_habits(stats).map(({ phrase }) => phrase),
      read_aloud: `${kicker}: ${title}, for ${habits.join(" and ")}.`,
    };
  },

  character: (stats, { voice, characters, character }) => {
    const { name, fact, line } = get_character_copy(character, stats, voice);
    const others = characters.length - 1;
    const has_rays = stats.buckets.items.filter((item) => item.count > 0).length >= 4;
    const kicker = `${voice === "me" ? "My" : "Your"} scroll animal`;
    return {
      kicker,
      headline: name,
      sentences: [fact, line],
      note:
        voice === "you" && has_rays
          ? `One ray is one ${stats.buckets.unit}${stats.buckets.busiest === null ? "" : ", red the busiest"}.`
          : undefined,
      actions: others > 0 ? { others: `Not you? See ${pluralize(others, "other", "others")}` } : undefined,
      read_aloud: `${kicker}: ${name}. ${fact} ${line}`,
    };
  },
};

function format_date(day: number, period: Story_Stats["period"]) {
  return format_day(day, { month: "long", day: "numeric", ...with_year(day, period) });
}

function get_like_remark(ratio: number) {
  if (ratio < 10) return "Hearts for everyone!";
  return ratio < 40 ? "Picky, but fair." : "Every heart is earned.";
}

function write_nights({ nights, latest_night }: Watch_Facts, period: Story_Stats["period"]) {
  const past_midnight = nights > 1 ? `${format_count(nights)} nights went on past midnight` : null;
  if (latest_night === null) return past_midnight && `${past_midnight}.`;
  const date = format_date(get_story_day(latest_night), period);
  const until = format_clock(latest_night);
  return past_midnight
    ? `${past_midnight}, the latest until ${until} on ${date}.`
    : `The latest night, ${date}, went on until ${until}.`;
}

/** The oldest of something is only worth a sentence when the rest of the story doesn't reach back that far. */
function is_from_before(time: number, period: Story_Stats["period"]) {
  return get_story_day(time) < period.start_day - MIN_DAYS_BEFORE;
}

function shorten(text: string) {
  const characters = split_characters(text.replace(/\s+/g, " "));
  if (characters.length <= MAX_QUOTE_LENGTH) return characters.join("");
  return `${characters.slice(0, MAX_QUOTE_LENGTH).join("").trimEnd()}…`;
}

/** Emoji made of several characters stay whole where the browser can tell. */
function split_characters(text: string) {
  if (typeof Intl.Segmenter !== "function") return Array.from(text);
  return Array.from(new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text), ({ segment }) => segment);
}

function with_watch(write: (watch: Watch_Facts, stats: Story_Stats, options: Copy_Options) => Slide_Copy): Write_Slide {
  return (stats, options) =>
    stats.watch ? write(stats.watch, stats, options) : { headline: "", sentences: [], read_aloud: "" };
}

/** A number and its unit never end up on two lines. */
function keep_units_together(copy: Slide_Copy): Slide_Copy {
  const keep = (text: string) =>
    text.replace(
      /(\d) (h|min|AM|PM|in|times?|videos?|comments?|hearts?|messages|hours?|days?|weeks?|months?|years?|seconds?)\b/g,
      "$1\u00A0$2",
    );
  return {
    ...copy,
    kicker: copy.kicker && keep(copy.kicker),
    headline: keep(copy.headline),
    sentences: copy.sentences.map(keep),
    below: copy.below?.map(keep),
    note: copy.note && keep(copy.note),
  };
}
