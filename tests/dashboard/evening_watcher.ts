import type { Your_Activity } from "@/types/App_Data_Schema";

type Video_List = Your_Activity["Watch History"]["VideoList"];

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * The watch history of a made-up person in New York, newest first as TikTok writes it. From June 8 to December 3, 2026
 * they watch 100 videos every evening from 8:50 PM, except on Tuesdays, and 400 on Saturday, September 12 from 8:30 PM.
 * So it is known by construction: 15,600 videos on 153 days, nothing after midnight, and the longest sitting on
 * September 12 from 8:30 to 11:49 PM.
 */
export function build_evening_watcher(): Video_List {
  const random = create_random(7);
  const videos: Video_List = [];
  for (let day = Date.UTC(2026, 5, 8); day <= Date.UTC(2026, 11, 3); day += DAY) {
    const is_long_evening = day === Date.UTC(2026, 8, 12);
    if (new Date(day).getUTCDay() === 2) continue;

    let time = day + (is_long_evening ? 20.5 * HOUR : 20 * HOUR + 50 * 60 * 1000) + get_new_york_offset(day);
    for (let index = 0; index < (is_long_evening ? 400 : 100); index += 1) {
      videos.push({ Date: format_utc(time), Link: create_link(time, random) });
      time += is_long_evening ? 30_000 : random(20, 36) * 1000;
    }
  }
  return videos.reverse();
}

/** A link whose video was uploaded between 1 hour and about 46 days before `time`. */
export function create_link(time: number, random: (min: number, max: number) => number) {
  const uploaded = Math.floor(time / 1000 - random(3600, 4e6));
  return build_video_link(uploaded * 1000, random(1, 2 ** 31));
}

export function build_video_link(uploaded: number, rest = 1) {
  return `https://www.tiktokv.com/share/video/${(BigInt(uploaded / 1000) << 32n) + BigInt(rest)}/`;
}

export function format_utc(time: number) {
  return new Date(time).toISOString().slice(0, 19).replace("T", " ");
}

function create_random(seed: number) {
  let state = seed;
  return (min: number, max: number) => {
    state = (state * 16807) % 2147483647;
    return min + Math.floor((state / 2147483647) * (max - min + 1));
  };
}

/** New York leaves daylight saving time on November 1, 2026. */
function get_new_york_offset(day: number) {
  return (day >= Date.UTC(2026, 10, 1) ? 5 : 4) * HOUR;
}
