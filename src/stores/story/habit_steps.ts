import { parse_export_date } from "@/lib/export_date";
import { Habit_Steps, SCALE_IDS, Scale_Id, get_step } from "@/lib/habit_counts/scales";
import { Subsection_Ref, get_issue_loss } from "@/stores/schema_drift";
import { get_story_day } from "@/stores/story/calculate_story_stats";
import { HABIT_VALUES, MIN_SHARE_DATED, MIN_VIDEOS } from "@/stores/story/habit_values";
import { Story_Stats, Watch_Facts } from "@/stores/story/story_types";
import { Validated_Sections } from "@/stores/types";

type List = { ref: Subsection_Ref; get_dates: (sections: Validated_Sections) => string[] | null | undefined };

const WATCH_HISTORY: List = {
  ref: { section: "Your Activity", subsection: "Watch History" },
  get_dates: ({ your_activity }) => your_activity?.["Watch History"].VideoList.map((video) => video.Date),
};

/** The list each habit is counted in, next to the watch history. */
const LISTS: Partial<Record<Scale_Id, List>> = {
  likes: {
    ref: { section: "Your Activity", subsection: "Like List" },
    get_dates: ({ your_activity }) => your_activity?.["Like List"].ItemFavoriteList.map((like) => like.date),
  },
  comments: {
    ref: { section: "Comment", subsection: "Comments" },
    get_dates: ({ comment }) => comment?.Comments.CommentsList.map((item) => item.date),
  },
  sent: {
    ref: { section: "Your Activity", subsection: "Share History" },
    get_dates: ({ your_activity }) => your_activity?.["Share History"].ShareHistoryList.map((share) => share.Date),
  },
  received: {
    ref: { section: "Direct Message", subsection: "Direct Messages" },
    get_dates: ({ direct_message }) =>
      direct_message &&
      Object.values(direct_message["Direct Messages"].ChatHistory).flatMap((chat) => chat.map((item) => item.Date)),
  },
  saves: {
    ref: { section: "Your Activity", subsection: "Favorite Videos" },
    get_dates: ({ your_activity }) => your_activity?.["Favorite Videos"].FavoriteVideoList.map((save) => save.Date),
  },
  searches: {
    ref: { section: "Your Activity", subsection: "Searches" },
    get_dates: ({ your_activity }) => your_activity?.Searches.SearchList.map((search) => search.Date),
  },
  posts: {
    ref: { section: "Post", subsection: "Posts" },
    get_dates: ({ post }) => post?.Posts.VideoList.map((item) => item.Date),
  },
};

const KNOWN_DATE = /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?: UTC|Z)?$/;
const WHOLE_MINUTE = /^.{17}00/;
const MIN_SHARED_DAYS = 28;
const MIN_DAYS = 10;
const MIN_CHAT_SHARES = 10;

/**
 * What somebody could share, or null when the file says too little about what is usual for them. After TikTok changes its
 * file, the story still shows what it can read, but nobody can take a wrong count back. So a habit is left out as soon as
 * something about its list is unusual, and all of them when it is the watch history.
 */
export function get_habit_steps(stats: Story_Stats, sections: Validated_Sections): Habit_Steps | null {
  if (!stats.watch || stats.watch.count < MIN_VIDEOS || stats.period.days < MIN_SHARED_DAYS) return null;
  if (!is_watch_history_trusted(stats.watch, sections)) return null;
  const steps: Habit_Steps = {};
  for (const id of SCALE_IDS) {
    const value = HABIT_VALUES[id](stats);
    if (value !== null && is_habit_trusted(id, stats, sections)) steps[id] = get_step(id, value);
  }
  return steps;
}

function is_watch_history_trusted({ age }: Watch_Facts, sections: Validated_Sections) {
  if (age.share_dated < MIN_SHARE_DATED || !is_read_completely(WATCH_HISTORY, sections)) return false;
  return !WATCH_HISTORY.get_dates(sections)?.every((date) => WHOLE_MINUTE.test(date));
}

function is_habit_trusted(id: Scale_Id, stats: Story_Stats, sections: Validated_Sections) {
  const list = LISTS[id];
  if (!list) return true;
  const start_day = id === "sent" && stats.shares ? stats.shares.start_day : stats.period.start_day;
  return (
    is_read_completely(list, sections) &&
    !is_cut_off(list.get_dates(sections) ?? [], start_day, stats.period.end_day) &&
    (id !== "received" || are_shared_videos_found(stats))
  );
}

function is_read_completely({ ref, get_dates }: List, sections: Validated_Sections) {
  const has_lost = sections.schema_issues.some(
    (issue) => issue.section === ref.section && issue.path[0] === ref.subsection && get_issue_loss(issue) !== "none",
  );
  return !has_lost && (get_dates(sections) ?? []).every((date) => KNOWN_DATE.test(date));
}

/**
 * A list that has nothing in a third of the period or more, at one end of it: TikTok exported less of it than of the watch
 * history, or it is from an older file than the rest. With entries on only a few days, it can as well be the person.
 */
function is_cut_off(dates: string[], start_day: number, end_day: number) {
  const days = new Set(dates.map((date) => get_story_day(parse_export_date(date))));
  if (days.size < MIN_DAYS) return false;
  let first = Infinity;
  let last = -Infinity;
  for (const day of days) {
    first = Math.min(first, day);
    last = Math.max(last, day);
  }
  const from = Math.max(first, start_day);
  const to = Math.min(last, end_day);
  return Math.max(from - start_day, end_day - to) > (to - from) / 2;
}

/** The share history says that videos went to chats, so chats without any are written in a way the app doesn't know. */
function are_shared_videos_found({ chats, shares }: Story_Stats) {
  const sent_in_app = shares ? shares.count - shares.outside.count : 0;
  return !chats || chats.videos_sent + chats.videos_received > 0 || sent_in_app < MIN_CHAT_SHARES;
}
