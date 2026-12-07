import { is_plausible_time, parse_export_date } from "@/lib/export_date";
import { estimate_video_time, get_story_day, move_first_night } from "@/stores/story/calculate_story_stats";
import type { Your_Activity } from "@/types/App_Data_Schema";

type Video_List = Your_Activity["Watch History"]["VideoList"];

export type Watch_View = {
  /** When the video came up, in milliseconds. */
  time: number;
  link: string;
  /** The day it counts to, which runs until 5 AM (see `get_story_day`). */
  day: number;
  /** How long it was probably watched. TikTok doesn't save this; see `estimate_video_time`. */
  estimated_ms: number;
};

const cache = new WeakMap<Video_List, Watch_View[]>();

/**
 * The watch history, newest first. Entries without a readable date are left out. The result is kept for as long as the
 * export is loaded, because several parts of the dashboard read it and a history can have hundreds of thousands of
 * entries.
 */
export function get_watch_views(video_list: Video_List): Watch_View[] {
  const cached = cache.get(video_list);
  if (cached) return cached;

  const now = Date.now();
  const views: Watch_View[] = [];
  for (const { Date: text, Link: link } of video_list) {
    const time = parse_export_date(text);
    if (!is_plausible_time(time, now)) continue;
    views.push({ time, link, day: get_story_day(time), estimated_ms: 0 });
  }
  views.sort((a, b) => a.time - b.time);
  move_first_night(views);
  views.reverse();

  let next_time = Infinity;
  for (const view of views) {
    view.estimated_ms = estimate_video_time(next_time - view.time);
    next_time = view.time;
  }

  cache.set(video_list, views);
  return views;
}
