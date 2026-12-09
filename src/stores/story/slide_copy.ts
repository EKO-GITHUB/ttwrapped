import { Message_Values } from "@/i18n/format_message";
import { get_locale, is_rtl, t } from "@/i18n/texts";
import { format_hour, format_minutes, format_short_month, format_time, get_locales, keep_together } from "@/lib/format";
import { APP_NAMES, is_app } from "@/stores/share_ways";
import { Slide_Id } from "@/stores/slide_sources";
import { DAY, get_story_day } from "@/stores/story/calculate_story_stats";
import { CHARACTERS, Character_Id, get_character_copy } from "@/stores/story/characters";
import { HABIT_TOTALS } from "@/stores/story/compare_habits";
import {
  format_age,
  format_ratio,
  get_block_unit,
  get_landmark,
  get_like_options,
  get_pile_unit,
  get_ratio_values,
  get_tenths,
  get_tile_unit,
  get_time_options,
  round_hours,
  round_minutes,
  round_ratio,
} from "@/stores/story/number_text";
import { get_habit_phrase, get_habits, get_scroll_title } from "@/stores/story/scroll_title";
import {
  format_day,
  format_moment,
  format_month_name,
  format_start,
  format_story_date,
  format_story_period,
  format_weekday,
  get_day_part_name,
  get_day_part_remark,
  get_hour_span,
  get_months,
  get_part_span,
  join_sentences,
  with_year,
} from "@/stores/story/story_text";
import {
  Chat_Facts,
  Comment_Facts,
  Guess,
  Outside_Shares,
  Private_Sentence,
  Slide_Copy,
  Slide_Question_Copy,
  Story_Stats,
  Voice,
  Watch_Facts,
} from "@/stores/story/story_types";
import { describe_study_place, get_study_place } from "@/stores/story/usage_study";

/** `guess` is the answer to the slide's own question. */
export type Copy_Options = { voice: Voice; guess: Guess; characters: Character_Id[]; character: Character_Id };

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

const AGE_LAYERS = ["day", "week", "month", "year", "older"] as const;

const FULL_DATE = { month: "long", day: "numeric", year: "numeric" } as const;

const NOTHING: Slide_Copy = { headline: "", sentences: [], read_aloud: "" };

/** Stands for a name or a quote until the sentence around it is cut in two. */
const WORDS_MARK = "\uE000";

/**
 * Everything the slides and their images say. Entries of a watch history are videos that were shown, so they "came up"
 * and were never "watched", and they aren't "your videos", which on TikTok are the ones somebody posted.
 */
export function get_slide_copy(id: Slide_Id, stats: Story_Stats, options: Copy_Options): Slide_Copy {
  const copy = WRITERS[id](stats, options);
  return {
    ...copy,
    // A language can have nothing to say above or below the headline.
    kicker: copy.kicker || undefined,
    sentences: copy.sentences.filter(Boolean),
    actions: options.voice === "me" ? undefined : copy.actions,
  };
}

/** The short name of a slide, under its picture. */
export function get_slide_label(id: Slide_Id) {
  return t(`story.slide_label_${id}`);
}

/** What a slide asks before it tells, or null. */
export function get_question(id: Slide_Id, { watch, likes }: Story_Stats): Slide_Question_Copy | null {
  const ask = (question: string, guesses: number[] | null, format: (guess: number) => string) =>
    guesses && {
      kicker: t("story.question_kicker"),
      question,
      options: guesses.map((guess) => ({ guess, label: keep_together(format(guess)) })),
      skip: t("story.question_skip"),
    };

  if (id === "time" && watch) {
    return ask(t("story.time_question"), get_time_options(watch), (minutes) =>
      t("story.time_question_option", { duration: format_minutes(minutes) }),
    );
  }
  if (id === "likes" && likes) return ask(t("story.likes_question"), get_like_options(likes), format_ratio);
  return null;
}

/** Pictures to share never tell what somebody guessed. */
function get_told_guess({ voice, guess }: Copy_Options) {
  return voice === "you" && typeof guess === "number" ? guess : null;
}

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
 * only be another date. Each is a function that writes it, because the store counts them before the texts are loaded.
 */
export function get_comment_facts({ creator, oldest, repeated }: Comment_Facts, period: Story_Stats["period"]) {
  const facts: (() => Private_Sentence)[] = [];
  if (creator) {
    const { username, comments: count } = creator;
    facts.push(() => cut_around(`@${username}`, (mark) => t("story.comments_creator", { username: mark, count })));
  }
  if (oldest && is_from_before(oldest.time, period)) {
    facts.push(() => {
      const date = format_moment(oldest.time, FULL_DATE);
      return cut_around(shorten(oldest.text), (mark) => t("story.comments_oldest", { date, text: mark }));
    });
  }
  if (repeated) {
    const { text, count } = repeated;
    facts.push(() => cut_around(shorten(text), (mark) => t("story.comments_repeated", { text: mark, count })));
  }
  return facts.slice(0, MAX_COMMENT_FACTS);
}

export function get_search_ends_sentence({ searches }: Story_Stats) {
  const { first = null, latest = null } = searches ?? {};
  if (!first || !latest || first === latest) return null;
  return t("story.searches_ends", { first: shorten(first), latest: shorten(latest) });
}

export function get_top_chat_sentence({ chats }: Story_Stats) {
  if (!chats?.top) return null;
  const { username, messages } = chats.top;
  return cut_around(username, (mark) => t("story.chats_top", { username: mark, count: messages }));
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
  if (id === "searches")
    return [...(stats.searches?.top.map(({ term }) => term) ?? []), get_search_ends_sentence(stats) ?? ""];
  return get_private_sentences(id, stats).map(({ before, words, after }) => `${before}${words}${after}`);
}

/** The part of it that is said by speech bubbles over the picture. */
export function get_private_sentences(id: Slide_Id, stats: Story_Stats): Private_Sentence[] {
  if (id === "comments" && stats.comments) {
    return get_comment_facts(stats.comments, stats.period).map((write) => write());
  }
  const chat = id === "chats" ? get_top_chat_sentence(stats) : null;
  return chat ? [chat] : [];
}

/** The words on screen, for the time a slide stays. Notes explain the drawing and aren't counted. */
export function count_words({ kicker, headline, sentences, below }: Slide_Copy, more: string[] = []) {
  const text = [kicker, headline, ...sentences, ...(below ?? []), ...more].filter(Boolean).join(" ");
  if (typeof Intl.Segmenter !== "function") return text.split(/\s+/).length;
  const pieces = new Intl.Segmenter(get_locales(), { granularity: "word" }).segment(text);
  return Array.from(pieces).filter((piece) => piece.isWordLike).length;
}

const WRITERS: Record<Slide_Id, Write_Slide> = {
  cover: (stats, { voice }) => {
    const { buckets, period, username, watch } = stats;
    const dates = format_story_period(stats);
    const busiest = buckets.busiest === null || buckets.items.length < 2 ? undefined : buckets.items[buckets.busiest];
    const date = busiest ? format_day(busiest.start_day, { month: "long", day: "numeric" }) : "";
    const values = { unit: buckets.unit, date };

    const sentences = [dates];
    if (voice === "you" && !watch) sentences.push(t("story.cover_without_watch_history"));
    if (voice === "you" && watch && is_short_story(watch)) {
      sentences.push(t("story.cover_short", { videos: watch.count, days: watch.days_opened }));
    }

    let note = t("story.cover_note", values);
    if (period.source === "other") note = t("story.cover_note_activity", values);
    else if (busiest) note = t(`story.cover_note_busiest_${voice}`, values);
    return {
      kicker: voice === "you" && username ? write_username(username) : undefined,
      headline: t(`story.cover_headline_${voice}`),
      sentences,
      note,
      read_aloud: join_sentences([
        t(`story.cover_read_aloud_${voice}`, { period: dates }),
        busiest && t("story.cover_read_aloud_busiest", values),
      ]),
    };
  },

  feed: with_watch((watch, stats, { voice, characters }) => {
    const values = { count: watch.count, start: format_start(stats) };
    const { kicker, headline, text } = tell("feed", voice, values);
    const landmark = get_landmark(watch.count);
    const stack = t(`story.feed_stack_${landmark.id}`, { count: landmark.times });
    const seconds = watch.seconds_per_video === null ? null : Math.max(1, Math.ceil(watch.seconds_per_video));
    const is_pace_told_later = characters[0] !== undefined && CHARACTERS[characters[0]].axis === "pace";
    return {
      kicker,
      headline,
      sentences: [text],
      below: [
        stack,
        ...(voice === "you" && seconds !== null && !is_pace_told_later ? [t("story.feed_pace", { seconds })] : []),
      ],
      note: t("story.feed_note", { count: get_block_unit(watch.count) }),
      read_aloud: join_sentences([t(`story.feed_read_aloud_${voice}`, values), stack]),
    };
  }),

  age: with_watch(({ age }, { period }, { voice }) => {
    const { oldest } = age;
    const values = { age: format_age(age.median) };
    const { kicker, headline, text } = tell("age", voice, values);
    const date = oldest && format_moment(oldest.time, voice === "me" ? { year: "numeric" } : FULL_DATE);
    const told_date = oldest && is_oldest_told(oldest.time, period, voice) ? date : null;
    const is_fossil = oldest !== null && period.end_day - oldest.time / DAY > FOSSIL_DAYS;
    return {
      kicker,
      headline,
      sentences: [text],
      below: told_date
        ? [t(is_fossil ? `story.age_fossil_${voice}` : `story.age_oldest_${voice}`, { date: told_date })]
        : undefined,
      labels: AGE_LAYERS.map((layer) => t(`story.age_layer_${layer}`)),
      actions: oldest ? { open: t("story.age_open") } : undefined,
      read_aloud: join_sentences([
        t(`story.age_read_aloud_${voice}`, values),
        told_date && t(`story.age_oldest_${voice}`, { date: told_date }),
      ]),
    };
  }),

  comments: (stats, { voice }) => {
    const { comments, period, watch } = stats;
    if (!comments) return NOTHING;
    const has_facts = get_comment_facts(comments, period).length > 0;
    const actions = has_facts
      ? {
          private: {
            show: t("story.comments_show"),
            keep: t("story.comments_keep_covered"),
            hide: t("story.comments_cover"),
          },
        }
      : undefined;
    const start = format_start(stats);
    if (!has_favorite_emoji(comments)) {
      const values = { count: comments.count, start };
      const { kicker, headline, text } = tell("comments", voice, values);
      const ratio = watch ? watch.different / comments.count : 0;
      const rate = ratio >= 2 && t("story.comments_rate", { count: round_ratio(ratio) });
      return {
        kicker,
        headline,
        sentences: [join_sentences([text, rate])],
        actions,
        note: t("story.comments_note", { count: comments.latest_lengths.length }),
        read_aloud: join_sentences([t(`story.comments_read_aloud_${voice}`, values), rate]),
      };
    }

    const [first, second] = comments.emoji;
    const values = { emoji: first?.glyph ?? "", count: first?.comments ?? 0, total: comments.count, start };
    const { kicker, headline, text } = tell("comments_emoji", voice, values);
    const runner_up =
      voice === "you" && second && t("story.comments_emoji_second", { emoji: second.glyph, count: second.comments });
    return {
      kicker,
      headline,
      sentences: [join_sentences([text, runner_up])],
      actions,
      read_aloud: t(`story.comments_emoji_read_aloud_${voice}`, values),
    };
  },

  time: with_watch((watch, { period }, options) => {
    const { voice } = options;
    const minutes = round_minutes(watch.minutes_per_day);
    const values = { duration: format_minutes(minutes), hours: round_hours(watch.total_hours) };
    const told_guess = get_told_guess(options);
    const right = told_guess === minutes ? t("story.time_guess_right") : "";
    const other =
      told_guess !== null && !right ? t("story.time_guess_other", { duration: format_minutes(told_guess) }) : "";
    const sitting = Math.floor(watch.longest_sitting.minutes);
    const longest =
      voice === "you" && sitting >= MIN_SITTING
        ? t("story.time_sitting", {
            duration: format_minutes(sitting),
            date: format_story_date(get_story_day(watch.longest_sitting.start), period),
          })
        : "";
    return {
      kicker: t("story.time_kicker", values),
      headline: t("story.time_headline", values),
      sentences: [join_sentences([t("story.time_text", values), right]), t("story.time_total", values), other, longest],
      note: t("story.time_note"),
      read_aloud: join_sentences([right || other, t("story.time_read_aloud", values)]),
    };
  }),

  searches: (stats, { voice }) => {
    const { count = 0, top = [] } = stats.searches ?? {};
    const values = { count, start: format_start(stats) };
    const { kicker, headline, text } = tell("searches", voice, values);
    const days = top[0]?.days ?? 0;
    const is_tied = top[1]?.days === days;
    const returning =
      voice === "you"
        ? [
            t(is_tied ? "story.searches_back_several" : "story.searches_back_one", { days }),
            days >= MANY_SEARCH_DAYS && !is_tied && t("story.searches_back_remark"),
          ]
        : [];
    return {
      kicker,
      headline,
      sentences: [join_sentences([text, ...returning])],
      note: voice === "you" ? t("story.searches_note") : undefined,
      labels: top.map((search) => t("story.searches_days", { days: search.days })),
      actions: {
        private: {
          show: t("story.searches_show"),
          keep: t("story.searches_keep_covered"),
          hide: t("story.searches_cover"),
        },
      },
      read_aloud: join_sentences([t(`story.searches_read_aloud_${voice}`, values), ...returning]),
    };
  },

  likes: (stats, options) => {
    const { voice } = options;
    const { likes } = stats;
    const count = likes?.count ?? 0;
    const ratio = likes?.ratio ?? null;
    const oldest = likes?.oldest && is_from_before(likes.oldest.time, stats.period) ? likes.oldest : null;
    const best_year = likes?.best_year;
    const below =
      oldest && voice === "you"
        ? [
            t("story.likes_oldest", { date: format_moment(oldest.time, FULL_DATE) }),
            ...(best_year
              ? [t("story.likes_best_year", { year: String(best_year.year), count: best_year.count })]
              : []),
          ]
        : undefined;
    const actions = oldest ? { open: t("story.likes_open") } : undefined;

    if (ratio === null) {
      const values = { count, start: format_start(stats) };
      const { kicker, headline, text } = tell("likes_total", voice, values);
      const unit = get_pile_unit(count);
      return {
        kicker,
        headline,
        sentences: [text],
        below,
        note: unit > 1 ? t("story.likes_total_note", { count: unit }) : undefined,
        actions,
        read_aloud: t(`story.likes_total_read_aloud_${voice}`, values),
      };
    }

    const values = get_ratio_values(ratio);
    const { kicker, headline, text } = tell("likes", voice, values);
    const unit = get_tenths(ratio) === null ? get_tile_unit(round_ratio(ratio)) : 1;
    const delay = likes?.seconds != null && t("story.likes_delay", { seconds: Math.max(1, Math.round(likes.seconds)) });
    const told_guess = get_told_guess(options);
    const is_right = told_guess !== null && format_ratio(told_guess) === format_ratio(ratio);
    const right = is_right ? t("story.likes_guess_right") : "";
    const other =
      told_guess !== null && !is_right
        ? t("story.likes_guess_other", { ratio: keep_together(format_ratio(told_guess)) })
        : "";
    return {
      kicker,
      headline,
      sentences: [join_sentences([text, right, get_like_remark(ratio), other, delay])],
      below,
      note: unit > 1 ? t("story.likes_note", { count: unit }) : undefined,
      actions,
      read_aloud: join_sentences([right || other, t(`story.likes_read_aloud_${voice}`, values), delay]),
    };
  },

  again: with_watch(({ comeback }, { period }, { voice }) => {
    if (!comeback) return NOTHING;
    const values = { how: comeback.is_liked ? "liked" : "saved", days: comeback.days };
    const [first, latest] = [comeback.first, comeback.last].map((time) =>
      format_story_date(get_story_day(time), period),
    );
    return {
      kicker: t(`story.again_kicker_${voice}`, values),
      headline: t("story.again_headline", values),
      sentences: [
        voice === "you" ? t("story.again_dates", { first: first!, latest: latest! }) : "",
        t("story.again_remark"),
      ],
      note: t("story.again_note"),
      actions: { open: t("story.again_open") },
      read_aloud: t(`story.again_read_aloud_${voice}`, values),
    };
  }),

  days: with_watch((watch, { period }, { voice }) => {
    const values = { opened: watch.days_opened, days: period.days };
    const { kicker, headline, text } = tell("days", voice, values);
    const { top, never } = watch.weekdays;
    const run =
      watch.days_opened === period.days
        ? t("story.days_every")
        : voice === "you" && write_longest_run(watch.longest_run, period);

    const sentences = [join_sentences([text, run]), write_months(watch, period, voice)];
    if (voice === "you" && never !== null) {
      sentences.push(t("story.days_never_weekday", { weekday: format_weekday(never) }));
    } else if (voice === "you" && top !== null) {
      sentences.push(t("story.days_top_weekday", { weekday: format_weekday(top) }));
    }
    return {
      kicker,
      headline,
      sentences,
      note: join_sentences([t("story.days_note"), !watch.busiest_day.is_tied && t("story.days_note_busiest")]),
      labels: get_months(period).map((month) => keep_together(format_short_month(month * DAY, { timeZone: "UTC" }))),
      read_aloud: join_sentences([t(`story.days_read_aloud_${voice}`, values), run]),
    };
  }),

  hours: with_watch((watch, { period }, { voice }) => {
    const { winner, window_count, windows, peak_hour } = watch;
    const has_peak = window_count === 100 && peak_hour !== null && windows[peak_hour]! >= MIN_PEAK;
    const details =
      voice === "you"
        ? [has_peak ? t("story.hours_peak", get_hour_span(peak_hour, 1)) : "", write_nights(watch, period)].filter(
            Boolean,
          )
        : [];
    const shared = {
      kicker: t(`story.hours_kicker_${voice}`),
      note: t(window_count < 100 ? "story.hours_note_few" : "story.hours_note"),
      labels: [5, 11, 17, 23].map(format_hour),
    };
    if (winner === null) {
      return {
        ...shared,
        headline: t("story.hours_even_headline"),
        sentences: [
          t("story.hours_even_text"),
          ...(details.length < 2 ? [t("story.hours_even_remark")] : []),
          ...details,
        ],
        read_aloud: t(`story.hours_even_read_aloud_${voice}`),
      };
    }
    const part = get_day_part_name(winner);
    const share = write_part_share(watch, winner);
    return {
      ...shared,
      headline: part,
      sentences: [share, ...(details.length < 2 ? [get_day_part_remark(winner)] : []), ...details],
      read_aloud: t("story.hours_read_aloud", { part, share }),
    };
  }),

  crowd: with_watch((watch, stats, { voice }) => {
    const place = get_study_place(stats);
    if (!place) return NOTHING;
    const values = { count: Math.round(watch.count / watch.days_opened) };
    const { kicker, headline, text } = tell("crowd", voice, values);
    const comparison = describe_study_place(place);
    return {
      kicker,
      headline,
      sentences: [text, comparison],
      note: t("story.crowd_note"),
      labels: [t("story.crowd_label_fewer"), t("story.crowd_label_more"), t(`story.crowd_label_${voice}`)],
      actions: { open: t("story.crowd_open") },
      read_aloud: join_sentences([t(`story.crowd_read_aloud_${voice}`, values), comparison]),
    };
  }),

  day: with_watch(({ busiest_day }, { period }, { voice }) => {
    const { day, times } = busiest_day;
    const [first, last] = [times[0] ?? 0, times.at(-1) ?? 0];
    const count = times.length;
    // Pictures never say at what time somebody was on TikTok that day.
    const values: Message_Values =
      voice === "me" ? { count } : { count, first: format_time(first), last: format_time(last) };
    // "10月11日(日)": the long one would be written without a space or brackets, right after the date.
    const weekday = get_locale() === "ja" ? "short" : "long";
    const format_busiest = (month: "long" | "short") =>
      format_day(day, { weekday, month, day: "numeric", ...with_year(day, period) });
    return {
      kicker: t(`story.day_kicker_${voice}`, values),
      // Bulgarian has no short month names: "неделя, 11.10".
      headline: format_busiest(get_locale() === "bg" ? "long" : "short"),
      sentences:
        voice === "me"
          ? [t("story.day_text_me", values)]
          : [t(`story.day_text_${get_day_span(first, last)}`, values), t("story.day_remark")],
      note: t("story.day_note"),
      actions: { open: t("story.day_open") },
      read_aloud: t(`story.day_read_aloud_${voice}`, { date: format_busiest("long"), count }),
    };
  }),

  chats: (stats, { voice }) => {
    const { chats, shares, period } = stats;
    if (!chats) return NOTHING;
    const { has_videos, is_split, count, unit } = get_chat_view(chats);
    const what = has_videos ? "videos" : "messages";
    const values = {
      what,
      count,
      start: format_start(stats),
      chats: has_videos ? chats.chats_with_videos : chats.chats,
      received: chats.videos_received,
      sent: chats.videos_sent,
    };
    const version = voice === "you" && is_split ? "split" : voice;
    const { most_sent: top_day } = chats;
    const is_day_special = top_day && top_day.count >= MIN_SENT_IN_A_DAY && top_day.count < chats.videos_sent;
    const most_sent = voice === "you" && has_videos && is_day_special ? top_day : null;
    const sent_outside = voice === "you" && shares ? write_outside_shares(shares.outside) : null;
    return {
      kicker: t(`story.chats_kicker_${voice}`, values),
      headline: t(`story.chats_headline_${what}`, values),
      sentences: [
        t(`story.chats_text_${version}`, values),
        most_sent
          ? t("story.chats_most_sent", { count: most_sent.count, date: format_story_date(most_sent.day, period) })
          : "",
        has_videos && !sent_outside && !most_sent ? t("story.chats_remark") : "",
      ],
      below: sent_outside ? [sent_outside] : undefined,
      note: unit > 1 ? t(`story.chats_note_${what}`, { count: unit }) : undefined,
      labels: is_split ? [t(`story.chats_label_to_${voice}`), t(`story.chats_label_from_${voice}`)] : [],
      actions: chats.top
        ? {
            private: {
              show: t("story.chats_show"),
              keep: t("story.chats_keep_covered"),
              hide: t("story.chats_cover"),
            },
          }
        : undefined,
      read_aloud: t(
        version === "split" ? "story.chats_read_aloud_split" : `story.chats_read_aloud_${what}_${version}`,
        values,
      ),
    };
  },

  title: (stats, { voice }) => {
    const scroll_title = get_scroll_title(stats);
    if (!scroll_title) return NOTHING;
    const { title, reason } = scroll_title;
    return {
      kicker: t(`story.title_kicker_${voice}`),
      headline: title,
      sentences: [reason],
      note: voice === "you" ? t(HABIT_TOTALS.counts ? "story.title_note_compared" : "story.title_note") : undefined,
      labels: get_habits(stats).map(get_habit_phrase),
      read_aloud: join_sentences([t(`story.title_read_aloud_${voice}`, { title }), reason]),
    };
  },

  character: (stats, { voice, characters, character }) => {
    const { buckets } = stats;
    const { name, fact, line } = get_character_copy(character, stats, voice);
    const others = characters.length - 1;
    const has_rays = buckets.items.filter((item) => item.count > 0).length >= 4;
    const note = buckets.busiest === null ? "story.character_note" : "story.character_note_busiest";
    return {
      kicker: t(`story.character_kicker_${voice}`),
      headline: name,
      sentences: [fact, line],
      note: voice === "you" && has_rays ? t(note, { unit: buckets.unit }) : undefined,
      actions: others > 0 ? { others: t("story.character_others", { count: others }) } : undefined,
      read_aloud: join_sentences([t(`story.character_read_aloud_${voice}`, { name }), fact, line]),
    };
  },
};

type Told_In_Three =
  "feed" | "age" | "comments" | "comments_emoji" | "searches" | "likes" | "likes_total" | "days" | "crowd";

/**
 * One sentence over three lines, with the number in the large one. Each line gets every value, so a language can put them
 * where its grammar wants them.
 */
function tell(id: Told_In_Three, voice: Voice, values: Message_Values) {
  return {
    kicker: t(`story.${id}_kicker_${voice}`, values),
    headline: t(`story.${id}_headline`, values),
    text: t(`story.${id}_text_${voice}`, values),
  };
}

/** Alone in a right-to-left line, "@name" would turn into "name@". */
function write_username(username: string) {
  return is_rtl() ? `\u2068@${username}\u2069` : `@${username}`;
}

function get_like_remark(ratio: number) {
  if (ratio < 10) return t("story.likes_remark_many");
  return t(ratio < 40 ? "story.likes_remark_some" : "story.likes_remark_few");
}

function write_longest_run({ first_day, days, times }: Watch_Facts["longest_run"], period: Story_Stats["period"]) {
  if (days < 2) return "";
  if (times > 1) return t("story.days_run_times", { days, times });
  return t("story.days_run_until", { days, date: format_story_date(first_day + days - 1, period) });
}

function write_months({ top_month, quiet_month }: Watch_Facts, period: Story_Stats["period"], voice: Voice) {
  if (!top_month) return "";
  const format_month = (day: number) => {
    const { year } = with_year(day, period);
    return year ? format_day(day, { month: "long", year }) : format_month_name(day);
  };
  const top = t(`story.days_month_${voice}`, { month: format_month(top_month.day), count: top_month.count });
  if (voice === "me" || !quiet_month || quiet_month.count > QUIET_MONTH * top_month.count) return top;
  const quiet = { month: format_month(quiet_month.day), count: quiet_month.count };
  return join_sentences([top, t(quiet.count > 0 ? "story.days_month_quiet" : "story.days_month_empty", quiet)]);
}

function write_part_share({ day_parts, part_windows, window_count, count }: Watch_Facts, part: number) {
  const span = get_part_span(part);
  const share = part_windows[part]!;
  if (day_parts[part] === count) return t("story.hours_share_all", span);
  if (share === window_count) return t("story.hours_share_nearly_all", span);
  return window_count < 100
    ? t("story.hours_share_few", { ...span, share, count: window_count })
    : t("story.hours_share", { ...span, share });
}

function write_nights({ nights, latest_night }: Watch_Facts, period: Story_Stats["period"]) {
  const has_several = nights > 1;
  if (latest_night === null) return has_several ? t("story.hours_nights", { count: nights }) : "";
  const latest = {
    date: format_story_date(get_story_day(latest_night), period),
    time: format_time(latest_night),
  };
  return has_several
    ? t("story.hours_nights_until", { count: nights, ...latest })
    : t("story.hours_latest_night", latest);
}

function get_day_span(first: number, last: number) {
  if (format_time(first) === format_time(last)) return "at_once";
  return new Date(last).getDate() === new Date(first).getDate() ? "span" : "night";
}

function write_outside_shares({ count, top }: Outside_Shares) {
  if (!top || count < MIN_OUTSIDE_SHARES) return null;
  const { way } = top;
  const share = top.count === count ? "all" : "most";
  return is_app(way)
    ? t(`story.chats_outside_${share}_app`, { count, top: top.count, app: APP_NAMES[way] })
    : t(`story.chats_outside_${share}_${way}`, { count, top: top.count });
}

/** The oldest of something is only worth a sentence when the rest of the story doesn't reach back that far. */
function is_from_before(time: number, period: Story_Stats["period"]) {
  return get_story_day(time) < period.start_day - MIN_DAYS_BEFORE;
}

function cut_around(words: string, write: (mark: string) => string): Private_Sentence {
  const [before = "", after = ""] = write(WORDS_MARK).split(WORDS_MARK);
  return { before, words, after };
}

function shorten(text: string) {
  const characters = split_characters(text.replace(/\s+/g, " "));
  if (characters.length <= MAX_QUOTE_LENGTH) return characters.join("");
  return `${characters.slice(0, MAX_QUOTE_LENGTH).join("").trimEnd()}…`;
}

/** Emoji made of several characters stay whole where the browser can tell. */
function split_characters(text: string) {
  if (typeof Intl.Segmenter !== "function") return Array.from(text);
  return Array.from(
    new Intl.Segmenter(get_locales(), { granularity: "grapheme" }).segment(text),
    ({ segment }) => segment,
  );
}

function with_watch(write: (watch: Watch_Facts, stats: Story_Stats, options: Copy_Options) => Slide_Copy): Write_Slide {
  return (stats, options) => (stats.watch ? write(stats.watch, stats, options) : NOTHING);
}
