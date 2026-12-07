import { get_upload_time, is_plausible_time, parse_export_date } from "@/lib/export_date";
import { get_locales } from "@/lib/format";
import { Subsection_Ref, did_subsection_fall_back } from "@/stores/schema_drift";
import { share_out } from "@/stores/story/number_text";
import {
  Chat_Facts,
  Comment_Facts,
  Like_Facts,
  Outside_Shares,
  Search_Facts,
  Share_Way,
  Story_Bucket,
  Story_Period,
  Story_Stats,
  Video_Link,
  Watch_Facts,
} from "@/stores/story/story_types";
import { Validated_Sections } from "@/stores/types";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** The hour at which a day of watching and the first part of the day begin. */
export const DAY_STARTS_AT = 5;
const MAX_PERIOD_DAYS = 365;
const MAX_DAYS_DRAWN_AS_DAYS = 62;
const MIN_DAYS_IN_WEEK = 4;
/** TikTok's share history goes back this far at most. */
const SHARE_HISTORY_DAYS = 180;

/** A longer gap between two videos is a break, not a video. */
export const BREAK = 10 * MINUTE;
const MAX_VIDEO_TIME = 3 * MINUTE;
/** Counted for the last video before a break, whose real time isn't in the export. */
const LAST_VIDEO_TIME = 21 * SECOND;

/** With fewer videos than this but more of anything else, the person probably cleared their watch history. */
const MIN_VIEWS = 20;

const MAX_HEART_DELAY = 10 * MINUTE;
const MIN_HEART_DELAYS = 20;
const MIN_LIKE_YEARS = 3;
const MIN_LIKES_OF_YEAR = 50;
/** A year that is only just ahead can fall behind when somebody takes back a few likes. */
const CLEAR_LEAD = 1.1;
const MIN_GAPS = 100;
const WINNING_LEAD = 3;
const MIN_MESSAGES_PER_SIDE = 5;
const MAX_EMOJI = 6;
const MAX_SEARCHES = 5;
const LATEST_COMMENTS = 10;
const MIN_COMEBACK_DAYS = 3;
const MIN_REPEATS = 3;
const MIN_MONTHS_TO_COMPARE = 3;
const MIN_DAYS_IN_MONTH = 15;
const MIN_WEEKS_TO_COMPARE = 8;
const WEEKDAY_LEAD = 1.1;
/** Minutes after 5 AM: from 9 PM to 4:30 AM. Later than that, the night only ended because the story day did. */
const NIGHT = { start: 16 * 60, end: 23.5 * 60 };

const HAS_EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const STARTS_WITH_EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2})/u;
const VIDEO_IN_TEXT = /\/(?:video|photo)\/\d{17,20}/;
const CREATOR_IN_LINK = /\btiktok\.com\/@([\w.]+)\//;

type Dated<T> = { time: number; item: T };
type View = { time: number; link: string; day: number; hour: number };
type Message = { time: number; is_mine: boolean; has_video: boolean };
type Chat = { username: string; messages: Message[] };
type Comment = {
  date: string;
  comment: string;
  originalPostUrl?: string;
  "original post link"?: string;
  url?: string;
};

type Share = { Date: string; SharedContent: string; Method: string };

/** Every list the story reads. A list that fell back or is `{}` in the export is null, so nobody takes it for empty. */
type Sources = {
  watch: { Date: string; Link: string }[] | null;
  likes: { date: string; link: string }[] | null;
  saves: { Date: string; Link: string }[] | null;
  shares: Share[] | null;
  searches: { Date: string; SearchTerm: string }[] | null;
  posts: { Date: string }[] | null;
  comments: Comment[] | null;
  chats: Record<string, { Date: string; From: string; Content: string }[]> | null;
  username: string | null;
};

type Time_Span = { first: number; last: number };
type Span = { period: Story_Period; end: number };
type Kept_Links = { liked: Set<string>; saved: Set<string> };

/**
 * Every number of the story, in one pass per list. The period ends at the newest entry of the watch history, not today,
 * and covers at most 365 days. `part` limits it to one part of a watch history that has gaps. Returns null when the export
 * has no dated activity at all.
 */
export function calculate_story_stats(
  sections: Validated_Sections,
  now: number,
  part: Time_Span = { first: -Infinity, last: Infinity },
): Story_Stats | null {
  const sources = read_sources(sections);
  const views = read_views(sources.watch, now, part);
  const likes = read_dated(sources.likes, (item) => item.date, now);
  const saves = read_dated(sources.saves, (item) => item.Date, now);
  const comments = read_dated(sources.comments, (item) => item.date, now);
  const chats = read_chats(sources.chats, sources.username, now);

  const own_activity = () => [likes, saves, comments, ...chats.map((chat) => chat.messages.filter((m) => m.is_mine))];
  const is_history_cleared =
    views.length < MIN_VIEWS && own_activity().reduce((total, list) => total + list.length, 0) >= MIN_VIEWS;
  const span = views.length > 0 && !is_history_cleared ? get_watch_span(views) : get_other_span(own_activity());
  if (!span) return null;

  const { period } = span;
  const views_inside = period.source === "watch" ? views.filter((view) => view.day >= period.start_day) : [];
  const links = {
    liked: new Set(likes.map((like) => like.item.link)),
    saved: new Set(saves.map((save) => save.item.Link)),
  };
  const watched = views_inside.length > 0 ? calculate_watch(views_inside, links, period, now) : null;
  const per_day = watched?.per_day ?? count_per_day(own_activity(), period);
  const share_period = { ...span, period: { ...period, start_day: get_share_start(period) } };

  const shares =
    sources.shares &&
    read_dated(sources.shares, (item) => item.Date, now).filter(({ time }) => is_inside(time, share_period));

  return {
    period,
    username: sources.username,
    buckets: create_buckets(per_day, period),
    watch: watched?.facts ?? null,
    likes: sources.likes && calculate_likes(likes, watched, span),
    comments: sources.comments && calculate_comments(comments, sources.username, span),
    searches:
      sources.searches &&
      calculate_searches(
        read_dated(sources.searches, (item) => item.Date, now),
        span,
      ),
    chats: sources.chats && calculate_chats(chats, span),
    saves: sources.saves && count_inside(saves, span),
    shares: shares && {
      count: shares.length,
      videos: views_inside.filter((view) => view.day >= share_period.period.start_day).length,
      start_day: share_period.period.start_day,
      outside: count_outside_shares(shares),
    },
    posts:
      sources.posts &&
      count_inside(
        read_dated(sources.posts, (item) => item.Date, now),
        span,
      ),
  };
}

/** The story day of a moment: before 5 AM it still belongs to the evening before. */
export function get_story_day(time: number): number {
  const date = new Date(time);
  return to_story_day(date, date.getHours());
}

function to_story_day(date: Date, hour: number) {
  return hour < DAY_STARTS_AT ? to_calendar_day(date) - 1 : to_calendar_day(date);
}

/** Whole calendar days, so a change to or from daylight saving time can't move a day. */
function to_calendar_day(date: Date) {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
}

/**
 * A history that starts at 3 AM has nothing from the evening before, so saying that it starts on that day would name a day
 * without videos. `views` are sorted, the oldest first.
 */
export function move_first_night(views: { time: number; day: number }[]) {
  const [first] = views;
  if (!first) return;
  const first_day = to_calendar_day(new Date(first.time));
  for (const view of views) {
    if (view.day >= first_day) return;
    view.day = first_day;
  }
}

function read_sources(sections: Validated_Sections): Sources {
  const { your_activity, comment, direct_message, post, profile, schema_issues } = sections;
  const read = <T>(ref: Subsection_Ref, get: () => T | undefined): T | null =>
    did_subsection_fall_back(schema_issues, ref) ? null : (get() ?? null);
  const read_activity = <T>(
    subsection: Extract<Subsection_Ref, { section: "Your Activity" }>["subsection"],
    get: () => T | undefined,
  ) => read({ section: "Your Activity", subsection }, get);

  return {
    watch: read_activity("Watch History", () => your_activity?.["Watch History"].VideoList),
    likes: read_activity("Like List", () => your_activity?.["Like List"].ItemFavoriteList),
    saves: read_activity("Favorite Videos", () => your_activity?.["Favorite Videos"].FavoriteVideoList),
    shares: read_activity("Share History", () => your_activity?.["Share History"].ShareHistoryList),
    searches: read_activity("Searches", () => your_activity?.Searches.SearchList),
    posts: read({ section: "Post", subsection: "Posts" }, () => post?.Posts.VideoList),
    comments: read({ section: "Comment", subsection: "Comments" }, () => comment?.Comments.CommentsList),
    chats: read(
      { section: "Direct Message", subsection: "Direct Messages" },
      () => direct_message?.["Direct Messages"].ChatHistory,
    ),
    username: read(
      { section: "Profile", subsection: "Profile Info" },
      () => profile?.["Profile Info"].ProfileMap.userName || undefined,
    ),
  };
}

function read_views(list: Sources["watch"], now: number, { first, last }: Time_Span): View[] {
  const views: View[] = [];
  for (const { Date: text, Link: link } of list ?? []) {
    const time = parse_export_date(text);
    if (!is_plausible_time(time, now) || time < first || time > last) continue;
    const date = new Date(time);
    const hour = date.getHours();
    views.push({ time, link, hour, day: to_story_day(date, hour) });
  }
  views.sort((a, b) => a.time - b.time);
  move_first_night(views);
  return views;
}

function read_dated<T>(list: readonly T[] | null, get_date: (item: T) => string, now: number): Dated<T>[] {
  const dated: Dated<T>[] = [];
  for (const item of list ?? []) {
    const time = parse_export_date(get_date(item));
    if (is_plausible_time(time, now)) dated.push({ time, item });
  }
  return dated;
}

/**
 * The partner's name is in the key ("Chat History with name:"). When it also appears as a sender, everything else is
 * the person's own, which still works after they renamed their account.
 */
function read_chats(chats: Sources["chats"], username: string | null, now: number): Chat[] {
  return Object.entries(chats ?? {}).map(([key, messages]) => {
    const partner = key.replace(/^Chat History with /, "").replace(/:$/, "");
    const does_partner_write = messages.some((message) => message.From === partner);
    return {
      username: partner,
      messages: read_dated(messages, (message) => message.Date, now).map(({ time, item }) => ({
        time,
        is_mine: does_partner_write ? item.From !== partner : item.From === username,
        has_video: VIDEO_IN_TEXT.test(item.Content),
      })),
    };
  });
}

function get_watch_span(views: View[]): Span {
  const first = views[0]!;
  const last = views.at(-1)!;
  return create_span(first.day, last.day, last.time, "watch");
}

function get_other_span(lists: { time: number }[][]): Span | null {
  let first = Infinity;
  let end = -Infinity;
  for (const list of lists) {
    for (const { time } of list) {
      if (time < first) first = time;
      if (time > end) end = time;
    }
  }
  return end >= first ? create_span(get_story_day(first), get_story_day(end), end, "other") : null;
}

function create_span(first_day: number, end_day: number, end: number, source: Story_Period["source"]): Span {
  const start_day = Math.max(first_day, end_day - MAX_PERIOD_DAYS + 1);
  return { period: { start_day, end_day, days: end_day - start_day + 1, source }, end };
}

function get_share_start(period: Story_Period) {
  return Math.max(period.start_day, period.end_day - SHARE_HISTORY_DAYS + 1);
}

/** Other lists may go on for a day after the newest video, since TikTok doesn't cut them all at the same moment. */
function is_inside(time: number, { period, end }: Span) {
  return time <= end + DAY && get_story_day(time) >= period.start_day;
}

function count_inside(list: { time: number }[], span: Span) {
  let count = 0;
  for (const { time } of list) if (is_inside(time, span)) count += 1;
  return count;
}

function count_per_day(lists: { time: number }[][], period: Story_Period) {
  const per_day = new Array<number>(period.days).fill(0);
  for (const list of lists) {
    for (const { time } of list) {
      const index = get_story_day(time) - period.start_day;
      if (index in per_day) per_day[index]! += 1;
    }
  }
  return per_day;
}

type Watched = { facts: Watch_Facts; per_day: number[]; liked_views: Map<string, number[]> };

function calculate_watch(views: View[], links: Kept_Links, period: Story_Period, now: number): Watched {
  const per_day = new Array<number>(period.days).fill(0);
  const per_hour = new Array<number>(24).fill(0);
  const gaps: number[] = [];
  const ages: number[] = [];
  const layers = [0, 0, 0, 0, 0];
  const seen = new Set<string>();
  const liked_views = new Map<string, number[]>();
  let longest_sitting = { start: views[0]?.time ?? 0, minutes: 0 };
  let sitting_start = longest_sitting.start;
  let watch_time = 0;
  let without_link = 0;
  let oldest: Video_Link | null = null;

  for (const [index, { time, link, day, hour }] of views.entries()) {
    const gap = (views[index + 1]?.time ?? Infinity) - time;
    per_day[day - period.start_day]! += 1;
    per_hour[hour]! += 1;
    watch_time += estimate_video_time(gap);
    if (gap < BREAK) gaps.push(gap);
    else {
      const minutes = (time - sitting_start) / MINUTE;
      if (minutes > longest_sitting.minutes) longest_sitting = { start: sitting_start, minutes };
      sitting_start = time + gap;
    }

    if (!link) {
      without_link += 1;
      continue;
    }
    if (links.liked.has(link)) {
      const times = liked_views.get(link);
      if (times) times.push(time);
      else liked_views.set(link, [time]);
    }

    const is_new = !seen.has(link);
    const did_stay = gap >= 10 * SECOND && gap < BREAK;
    if (!is_new && !did_stay) continue;
    seen.add(link);
    const uploaded_at = get_upload_time(link, now);
    const age = time - uploaded_at;
    if (!(age >= -MINUTE)) continue;
    if (did_stay && (!oldest || uploaded_at < oldest.time)) oldest = { time: uploaded_at, link };
    if (!is_new) continue;
    ages.push(Math.max(0, age));
    layers[get_age_layer(age)]! += 1;
  }

  const days_opened = per_day.filter(Boolean).length;
  const busiest = index_of_last_max(per_day);
  const busiest_views = views.filter((view) => view.day === period.start_day + busiest);

  return {
    per_day,
    liked_views,
    facts: {
      count: views.length,
      different: seen.size + without_link,
      days_opened,
      ...calculate_day_parts(per_hour, views.length),
      minutes_per_day: watch_time / MINUTE / days_opened,
      total_hours: watch_time / HOUR,
      seconds_per_video: gaps.length >= MIN_GAPS ? get_median(gaps) / SECOND : null,
      per_day,
      longest_run: find_longest_run(per_day, period),
      peak_hour: index_of_only_max(per_hour),
      weekdays: compare_weekdays(per_day, period),
      longest_sitting,
      ...compare_months(per_day, period),
      latest_night: find_latest_night(views),
      nights: new Set(views.filter((view) => view.hour < DAY_STARTS_AT).map((view) => view.day)).size,
      comeback: find_comeback(views, links),
      busiest_day: {
        day: period.start_day + busiest,
        times: busiest_views.map((view) => view.time),
        first_link: busiest_views[0]?.link ?? "",
        is_tied: index_of_only_max(per_day) === null,
      },
      age: {
        dated: ages.length,
        share_dated: seen.size > 0 ? ages.length / seen.size : 0,
        median: get_median(ages),
        layers,
        oldest,
      },
    },
  };
}

function find_longest_run(per_day: number[], period: Story_Period): Watch_Facts["longest_run"] {
  let best = { first_day: period.start_day, days: 0, times: 0 };
  let days = 0;
  for (const [index, count] of per_day.entries()) {
    days = count > 0 ? days + 1 : 0;
    if (days === 0 || days < best.days) continue;
    const times = days === best.days ? best.times + 1 : 1;
    best = { first_day: period.start_day + index - days + 1, days, times };
  }
  return best;
}

/** Compares videos on each weekday with how often that weekday came in the period. */
function compare_weekdays(per_day: number[], period: Story_Period): Watch_Facts["weekdays"] {
  const weekdays = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, days: 0, count: 0 }));
  for (const [index, count] of per_day.entries()) {
    const weekday = weekdays[get_weekday(period.start_day + index)]!;
    weekday.days += 1;
    weekday.count += count;
  }
  if (weekdays.some(({ days }) => days < MIN_WEEKS_TO_COMPARE)) return { top: null, never: null };

  const [first, second] = weekdays
    .map((entry) => ({ ...entry, rate: entry.count / entry.days }))
    .sort((a, b) => b.rate - a.rate);
  const empty = weekdays.filter(({ count }) => count === 0);
  return {
    top: first!.rate >= WEEKDAY_LEAD * second!.rate ? first!.weekday : null,
    never: empty.length === 1 ? empty[0]!.weekday : null,
  };
}

function compare_months(per_day: number[], period: Story_Period): Pick<Watch_Facts, "top_month" | "quiet_month"> {
  const months = new Map<number, { day: number; days: number; count: number }>();
  for (const [index, count] of per_day.entries()) {
    const date = new Date((period.start_day + index) * DAY);
    const day = Date.UTC(date.getUTCFullYear(), date.getUTCMonth()) / DAY;
    const month = months.get(day) ?? { day, days: 0, count: 0 };
    month.days += 1;
    month.count += count;
    months.set(day, month);
  }
  const ranked = [...months.values()].sort((a, b) => b.count - a.count);
  const [first, second] = ranked;
  const comparable = ranked.filter((month) => month.days >= MIN_DAYS_IN_MONTH);
  const whole = ranked.filter((month) => month.days === get_days_in_month(month.day));
  const [last, next_to_last] = whole.toReversed();
  const has_top = comparable.length >= MIN_MONTHS_TO_COMPARE && first && first.count !== second?.count;
  const has_quiet = whole.length >= MIN_MONTHS_TO_COMPARE && last && last.count !== next_to_last?.count;
  return {
    top_month: has_top ? { day: first.day, count: first.count } : null,
    quiet_month: has_quiet ? { day: last.day, count: last.count } : null,
  };
}

function get_days_in_month(first_day: number) {
  const date = new Date(first_day * DAY);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
}

function find_latest_night(views: View[]): number | null {
  let latest: number | null = null;
  let latest_minute = NIGHT.start;
  for (const { time, hour } of views) {
    if (hour >= DAY_STARTS_AT && hour < 21) continue;
    const minute = ((hour - DAY_STARTS_AT + 24) % 24) * 60 + new Date(time).getMinutes();
    if (minute > NIGHT.end) return null;
    if (minute < latest_minute) continue;
    latest = time;
    latest_minute = minute;
  }
  return latest;
}

/**
 * Only among liked and saved videos: what comes up most often in a feed is mostly ads, which people leave after a
 * second.
 */
function find_comeback(views: View[], links: Kept_Links): Watch_Facts["comeback"] {
  const videos = new Map<string, { days: number; last_day: number; first: number; last: number }>();
  let best: Watch_Facts["comeback"] = null;

  for (const { time, link, day } of views) {
    const is_liked = links.liked.has(link);
    if (!link || (!is_liked && !links.saved.has(link))) continue;
    const video = videos.get(link) ?? { days: 0, last_day: -1, first: time, last: time };
    if (video.last_day !== day) video.days += 1;
    video.last_day = day;
    video.last = time;
    videos.set(link, video);
    if (video.days >= Math.max(MIN_COMEBACK_DAYS, best?.days ?? 0)) {
      best = { link, is_liked, days: video.days, first: video.first, last: video.last };
    }
  }
  return best;
}

/** The export doesn't say how long a video was watched, only when the next one came up. */
export function estimate_video_time(gap: number) {
  return gap >= BREAK ? LAST_VIDEO_TIME : Math.min(gap, MAX_VIDEO_TIME);
}

function get_age_layer(age: number) {
  if (age < DAY) return 0;
  if (age < 7 * DAY) return 1;
  if (age < 30 * DAY) return 2;
  return age < 365 * DAY ? 3 : 4;
}

/** Windows go to the parts first and then to their hours, so a part's windows always match the number in the text. */
function calculate_day_parts(per_hour: number[], count: number) {
  const day_parts: Watch_Facts["day_parts"] = [0, 0, 0, 0];
  const hours_of = (part: number) => [0, 1, 2, 3, 4, 5].map((index) => (DAY_STARTS_AT + part * 6 + index) % 24);
  for (const part of [0, 1, 2, 3] as const) {
    for (const hour of hours_of(part)) day_parts[part] += per_hour[hour]!;
  }

  const window_count = Math.min(100, count);
  const part_windows = share_out(day_parts, window_count);
  const windows = new Array<number>(24).fill(0);
  for (const [part, total] of part_windows.entries()) {
    const hours = hours_of(part);
    const shares = share_out(
      hours.map((hour) => per_hour[hour]!),
      total,
    );
    for (const [index, hour] of hours.entries()) windows[hour] = shares[index]!;
  }

  const [first, second] = [0, 1, 2, 3].sort((a, b) => day_parts[b]! - day_parts[a]! || a - b);
  const lead = (100 * (day_parts[first!]! - day_parts[second!]!)) / count;
  return { day_parts, part_windows, window_count, windows, winner: lead >= WINNING_LEAD ? first! : null };
}

/**
 * Calendar weeks, because weeks counted back from the last day move the busiest one with the day of the export. A few
 * days at either end are left out, unless more came up on them than in any whole week.
 */
function create_buckets(per_day: number[], period: Story_Period): Story_Stats["buckets"] {
  const unit = period.days <= MAX_DAYS_DRAWN_AS_DAYS ? "day" : "week";
  const all: (Story_Bucket & { days: number })[] = [];

  for (let start = 0, end = 0; start < period.days; start = end) {
    end = unit === "day" ? start + 1 : Math.min(period.days, start + 7 - get_weekday(period.start_day + start));
    let count = 0;
    for (let index = start; index < end; index += 1) count += per_day[index]!;
    all.push({ start_day: period.start_day + start, count, days: end - start });
  }

  const is_long_enough = ({ days }: { days: number }) => unit === "day" || days >= MIN_DAYS_IN_WEEK;
  const most = Math.max(0, ...all.filter(is_long_enough).map(({ count }) => count));
  const items = all.filter((bucket) => is_long_enough(bucket) || bucket.count > most);
  const counts = items.map((item) => item.count);
  return { unit, items, most: Math.max(0, ...counts), busiest: index_of_only_max(counts) };
}

/** 0 is Monday; 1970-01-01 was a Thursday. */
function get_weekday(day: number) {
  return (day + 3) % 7;
}

function calculate_likes(
  likes: Dated<{ date: string; link: string }>[],
  watched: Watched | null,
  span: Span,
): Like_Facts {
  const delays: number[] = [];
  let count = 0;
  let oldest: Video_Link | null = null;

  for (const { time, item } of likes) {
    if (!oldest || time < oldest.time) oldest = { time, link: item.link };
    if (!is_inside(time, span)) continue;
    count += 1;

    let last_view = -Infinity;
    for (const view of watched?.liked_views.get(item.link) ?? []) {
      if (view <= time && view > last_view) last_view = view;
    }
    if (time - last_view <= MAX_HEART_DELAY) delays.push(time - last_view);
  }

  return {
    count,
    ratio: watched && count > 0 ? watched.facts.different / count : null,
    seconds: delays.length >= MIN_HEART_DELAYS ? get_median(delays) / SECOND : null,
    oldest,
    best_year: find_best_year(likes.map(({ time }) => time)),
  };
}

function find_best_year(times: number[]): Like_Facts["best_year"] {
  const years = new Map<number, number>();
  for (const time of times) {
    const year = new Date(time).getFullYear();
    years.set(year, (years.get(year) ?? 0) + 1);
  }
  const [best, second] = [...years].sort(([, a], [, b]) => b - a);
  if (!best || !second || years.size < MIN_LIKE_YEARS) return null;
  const [year, count] = best;
  return count >= MIN_LIKES_OF_YEAR && count >= second[1] * CLEAR_LEAD ? { year, count } : null;
}

/**
 * Ranks emoji by the comments they are in, so a single comment full of one can't win. Comments that tag somebody are never
 * quoted: friends stay off the screen, and a name with a space can't be told from the words after it.
 */
function calculate_comments(comments: Dated<Comment>[], own_name: string | null, span: Span): Comment_Facts {
  const find_emoji = create_emoji_finder();
  const emoji = new Map<string, Comment_Facts["emoji"][number]>();
  let count = 0;
  let with_emoji = 0;
  let oldest: Comment_Facts["oldest"] = null;
  const texts = new Map<string, NonNullable<Comment_Facts["repeated"]>>();
  const creators = new Map<string, number>();
  const lengths: { time: number; length: number }[] = [];

  for (const { time, item } of comments) {
    const is_quotable = item.comment.trim() !== "" && !item.comment.includes("@");
    if (is_quotable && (!oldest || time < oldest.time)) oldest = { time, text: item.comment.trim() };
    if (!is_inside(time, span)) continue;
    count += 1;

    const text = item.comment.trim().replace(/\s+/g, " ");
    if (is_quotable && /\p{L}/u.test(text)) {
      const known = texts.get(text.toLowerCase());
      texts.set(text.toLowerCase(), { text: known?.text ?? text, count: (known?.count ?? 0) + 1 });
    }
    const creator = CREATOR_IN_LINK.exec(`${item.originalPostUrl} ${item["original post link"]} ${item.url}`)?.[1];
    if (creator && creator !== own_name) creators.set(creator, (creators.get(creator) ?? 0) + 1);

    if (text) lengths.push({ time, length: Array.from(text).length });

    const in_comment = find_emoji(item.comment);
    if (in_comment.size > 0) with_emoji += 1;
    for (const [key, glyph] of in_comment) {
      const known = emoji.get(key);
      emoji.set(key, {
        glyph: known && known.glyph.length >= glyph.length ? known.glyph : glyph,
        comments: (known?.comments ?? 0) + 1,
        last: Math.max(known?.last ?? 0, time),
      });
    }
  }

  const ranked = [...emoji.values()].sort((a, b) => b.comments - a.comments || b.last - a.last);
  const [repeated] = [...texts.values()].sort((a, b) => b.count - a.count);
  const [creator, next_creator] = [...creators].sort((a, b) => b[1] - a[1]);
  return {
    count,
    with_emoji,
    emoji: ranked.slice(0, MAX_EMOJI),
    latest_lengths: lengths
      .sort((a, b) => a.time - b.time)
      .slice(-LATEST_COMMENTS)
      .map(({ length }) => length),
    oldest,
    repeated: repeated && repeated.count >= MIN_REPEATS ? repeated : null,
    creator:
      creator && creator[1] >= MIN_REPEATS && creator[1] !== next_creator?.[1]
        ? { username: creator[0], comments: creator[1] }
        : null,
  };
}

/**
 * Finds the different emoji in a text. Skin tones and the invisible "show as emoji" mark don't make a different one. Without
 * `Intl.Segmenter` nobody can tell where an emoji ends, so it finds none.
 */
export function create_emoji_finder(): (text: string) => Map<string, string> {
  const segmenter =
    typeof Intl.Segmenter === "function" ? new Intl.Segmenter(get_locales(), { granularity: "grapheme" }) : null;
  return (text) => {
    const found = new Map<string, string>();
    if (!segmenter || !HAS_EMOJI.test(text)) return found;
    for (const { segment } of segmenter.segment(text)) {
      if (!STARTS_WITH_EMOJI.test(segment) || /^[©®™]/.test(segment)) continue;
      const glyph = segment.replace(/[\u{1F3FB}-\u{1F3FF}]/gu, "");
      const key = glyph.replaceAll("\uFE0F", "");
      if (glyph.length > (found.get(key)?.length ?? 0)) found.set(key, glyph);
    }
    return found;
  };
}

function calculate_searches(searches: Dated<{ SearchTerm: string }>[], span: Span): Search_Facts {
  const terms = new Map<string, { term: string; days: Set<number>; count: number; last: number }>();
  let count = 0;
  let first: { time: number; term: string } | null = null;
  let latest: { time: number; term: string } | null = null;

  for (const { time, item } of searches) {
    if (!is_inside(time, span)) continue;
    count += 1;
    const term = item.SearchTerm.trim().replace(/\s+/g, " ");
    if (!term) continue;
    if (!first || time < first.time) first = { time, term };
    if (!latest || time > latest.time) latest = { time, term };

    const key = term.toLowerCase();
    const known = terms.get(key) ?? { term, days: new Set<number>(), count: 0, last: 0 };
    known.days.add(get_story_day(time));
    known.count += 1;
    if (time >= known.last) {
      known.last = time;
      known.term = term;
    }
    terms.set(key, known);
  }

  const ranked = [...terms.values()].sort((a, b) => b.days.size - a.days.size || b.count - a.count || b.last - a.last);
  return {
    count,
    top: ranked.slice(0, MAX_SEARCHES).map(({ term, days }) => ({ term, days: days.size })),
    first: first?.term ?? null,
    latest: latest?.term ?? null,
  };
}

/** Only chats in which both sides wrote, so a shop's messages or an unanswered one don't count as a conversation. */
function calculate_chats(chats: Chat[], span: Span): Chat_Facts {
  const conversations = chats
    .map(({ username, messages }) => {
      const totals = { username, mine: 0, theirs: 0, videos_sent: 0, videos_received: 0, last: 0 };
      const sent_on: number[] = [];
      for (const { time, is_mine, has_video } of messages) {
        if (!is_inside(time, span)) continue;
        totals[is_mine ? "mine" : "theirs"] += 1;
        if (has_video) totals[is_mine ? "videos_sent" : "videos_received"] += 1;
        if (has_video && is_mine) sent_on.push(get_story_day(time));
        totals.last = Math.max(totals.last, time);
      }
      return { ...totals, messages: totals.mine + totals.theirs, sent_on };
    })
    .filter((chat) => chat.mine >= MIN_MESSAGES_PER_SIDE && chat.theirs >= MIN_MESSAGES_PER_SIDE)
    .sort((a, b) => b.messages - a.messages || b.last - a.last);

  const sum = (key: "messages" | "videos_sent" | "videos_received") =>
    conversations.reduce((total, chat) => total + chat[key], 0);
  const top = conversations[0];
  return {
    chats: conversations.length,
    chats_with_videos: conversations.filter((chat) => chat.videos_sent + chat.videos_received > 0).length,
    messages: sum("messages"),
    videos_received: sum("videos_received"),
    videos_sent: sum("videos_sent"),
    most_sent: find_top_day(conversations.flatMap((chat) => chat.sent_on)),
    top: top?.username ? { username: top.username, messages: top.messages } : null,
  };
}

/** Null when no day is the only one with the most. */
function find_top_day(days: number[]) {
  const counts = new Map<number, number>();
  for (const day of days) counts.set(day, (counts.get(day) ?? 0) + 1);
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
  return first && first[1] !== second?.[1] ? { day: first[0], count: first[1] } : null;
}

/** In-app shares have names like "chat_head"; unknown ways are left out, since they could be either. */
const OUTSIDE_WAYS: Record<string, Share_Way> = {
  copy: "link",
  copy_link: "link",
  whatsapp: "whatsapp",
  whatsapp_status: "whatsapp",
  sms: "sms",
  imessage: "sms",
  messenger: "messenger",
  facebook: "facebook",
  instagram: "instagram",
  instagram_direct: "instagram",
  instagram_story: "instagram",
  snapchat: "snapchat",
  telegram: "telegram",
  twitter: "x",
  discord: "discord",
  email: "email",
};

function count_outside_shares(shares: Dated<Share>[]): Outside_Shares {
  const ways = new Map<Share_Way, number>();
  let count = 0;
  for (const { item } of shares) {
    const way = OUTSIDE_WAYS[item.Method.trim().toLowerCase()];
    if (!way || !/video|^$/i.test(item.SharedContent.trim())) continue;
    count += 1;
    ways.set(way, (ways.get(way) ?? 0) + 1);
  }
  const [top] = [...ways].sort((a, b) => b[1] - a[1]);
  return { count, top: top ? { way: top[0], count: top[1] } : null };
}

/** Null when the highest value is there more than once. */
function index_of_only_max(values: number[]) {
  const best = index_of_last_max(values);
  return values.indexOf(values[best]!) === best ? best : null;
}

function index_of_last_max(values: number[]) {
  let best = 0;
  for (const [index, value] of values.entries()) if (value >= values[best]!) best = index;
  return best;
}

function get_median(values: number[]) {
  if (values.length === 0) return Number.NaN;
  const sorted = Float64Array.from(values).sort();
  const middle = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}
