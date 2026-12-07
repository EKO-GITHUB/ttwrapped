import { Habit_Steps, SCALE_IDS, Scale_Id, get_step } from "@/lib/habit_counts/scales";
import { Story_Stats } from "@/stores/story/story_types";

export const MIN_VIDEOS = 200;
const MIN_DATED_VIDEOS = 100;
/** As on the slide about video age. */
export const MIN_SHARE_DATED = 0.8;
const MIN_SHARED_DAYS = 28;
const DAYS_PER_MONTH = 30;

/** Where somebody is on each scale, also with nothing at all, or null when the file doesn't say. */
export const HABIT_VALUES: Record<Scale_Id, (stats: Story_Stats) => number | null> = {
  likes: (stats) => get_per_video(stats, stats.likes?.count),
  pace: get_pace,
  comments: (stats) => get_per_video(stats, stats.comments?.count),
  sent: get_sent_per_video,
  received: ({ chats, period }) => chats && chats.videos_received / (period.days / 7),
  saves: (stats) => get_per_video(stats, stats.saves),
  new_videos: (stats) => to_percent(get_age_share(stats, 0)),
  old_videos: (stats) => to_percent(get_age_share(stats, 4)),
  searches: get_searches_per_day,
  posts: ({ posts, period }) => posts && posts / (period.days / DAYS_PER_MONTH),
};

/** What somebody could share, or null when the file covers too little to say what is usual for them. */
export function get_habit_steps(stats: Story_Stats): Habit_Steps | null {
  if (!stats.watch || stats.watch.count < MIN_VIDEOS || stats.period.days < MIN_SHARED_DAYS) return null;
  const steps: Habit_Steps = {};
  for (const id of SCALE_IDS) {
    const value = HABIT_VALUES[id](stats);
    if (value !== null) steps[id] = get_step(id, value);
  }
  return steps;
}

/** More likes than videos means that the two lists don't belong together. */
export function get_per_video({ watch }: Story_Stats, count: number | null | undefined, minimum = 0) {
  if (!watch || watch.count < MIN_VIDEOS || count == null || count < minimum || count > watch.different) return null;
  return count / watch.different;
}

export function get_pace({ watch }: Story_Stats) {
  return watch && watch.count >= MIN_VIDEOS ? watch.seconds_per_video : null;
}

export function get_sent_per_video({ watch, shares }: Story_Stats, minimum = 0) {
  if (!watch || watch.count < MIN_VIDEOS || !shares || shares.videos === 0) return null;
  return shares.count >= minimum && shares.count <= shares.videos ? shares.count / shares.videos : null;
}

export function get_searches_per_day({ watch, searches }: Story_Stats, minimum = 0) {
  if (!watch || watch.count < MIN_VIDEOS || !searches || searches.count < minimum) return null;
  return searches.count / watch.days_opened;
}

export function get_age_share({ watch }: Story_Stats, layer: 0 | 4) {
  if (!watch || watch.count < MIN_VIDEOS || watch.age.dated < MIN_DATED_VIDEOS) return null;
  if (watch.age.share_dated < MIN_SHARE_DATED) return null;
  return watch.age.layers[layer]! / watch.age.dated;
}

function to_percent(share: number | null) {
  return share === null ? null : share * 100;
}
