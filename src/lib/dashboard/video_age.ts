import { get_upload_time } from "@/lib/export_date";
import { BREAK } from "@/stores/story/calculate_story_stats";
import type { Watch_View } from "./watch_views";

export type Age_Group_Id = "day" | "week" | "month" | "year" | "older";

export type Video_Ages = {
  /** Videos whose upload time could be read. Each counts once, when it first came up. */
  videos: number;
  /** All different videos, also those whose link doesn't say when they were posted. */
  different: number;
  /** Half the videos were newer than this when they came up. */
  median_ms: number;
  groups: { id: Age_Group_Id; videos: number }[];
  /** The oldest one somebody stayed on, at its first view or a later one, as in the story. Null when there is none. */
  oldest: { link: string; uploaded: number; watched: number } | null;
};

const SECOND = 1000;
const DAY = 24 * 60 * 60 * SECOND;
/** Clocks differ a little, so a video can seem to come up just before its upload. */
const CLOCK_DIFFERENCE = 60 * SECOND;
const SHORTEST_STAY = 10 * SECOND;

const VIDEO_ID = /\/(?:video|photo)\/(\d{17,20})/;

const AGE_GROUPS: { id: Age_Group_Id; below: number }[] = [
  { id: "day", below: DAY },
  { id: "week", below: 7 * DAY },
  { id: "month", below: 30 * DAY },
  { id: "year", below: 365 * DAY },
  { id: "older", below: Infinity },
];

/**
 * When a video was posted, or null when its link doesn't say. `seen_time` is when it was watched, liked or sent: a later
 * upload can't be right.
 */
export function get_posted_time(link: string, seen_time: number): number | null {
  const time = get_upload_time(link, seen_time + CLOCK_DIFFERENCE);
  return Number.isNaN(time) ? null : time;
}

export function get_video_id(link: string): string | null {
  return VIDEO_ID.exec(link)?.[1] ?? null;
}

/** How old the videos were when they first came up, or null when no upload time can be read. */
export function calculate_video_ages(views: Watch_View[]): Video_Ages | null {
  const seen = new Set<string>();
  const ages: number[] = [];
  const groups = AGE_GROUPS.map(({ id }) => ({ id, videos: 0 }));
  let oldest: Video_Ages["oldest"] = null;
  for (let index = views.length - 1; index >= 0; index -= 1) {
    const view = views[index];
    if (!view?.link) continue;
    const is_new = !seen.has(view.link);
    const stay = (views[index - 1]?.time ?? Infinity) - view.time;
    const did_stay = stay >= SHORTEST_STAY && stay < BREAK;
    if (!is_new && !did_stay) continue;
    seen.add(view.link);
    const uploaded = get_posted_time(view.link, view.time);
    if (uploaded === null) continue;
    if (did_stay && (!oldest || uploaded < oldest.uploaded)) {
      oldest = { link: view.link, uploaded, watched: view.time };
    }
    if (!is_new) continue;

    const age = Math.max(0, view.time - uploaded);
    ages.push(age);
    const group = groups[AGE_GROUPS.findIndex(({ below }) => age < below)];
    if (group) group.videos += 1;
  }
  if (ages.length === 0) return null;

  return { videos: ages.length, different: seen.size, median_ms: get_median(ages), groups, oldest };
}

function get_median(values: number[]) {
  const sorted = Float64Array.from(values).sort();
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? upper) + upper) / 2;
}
