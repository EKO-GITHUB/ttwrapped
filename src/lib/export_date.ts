const DAY = 24 * 60 * 60 * 1000;

/** TikTok began as musical.ly in 2014. */
const FIRST_TIME = Date.UTC(2014, 0, 1);

/** TikTok writes 1970 where an entry has no date, and a wrong clock can put entries into the future. */
export function is_plausible_time(time: number, now = Date.now()): boolean {
  return time >= FIRST_TIME && time <= now + 2 * DAY;
}

/**
 * Milliseconds for one of the export's date-times, or NaN. TikTok writes UTC, mostly without saying so: "2026-12-04
 * 01:09:45", the same with " UTC", or ISO. Digits are read by position because a history has hundreds of thousands of
 * them and a regular expression takes several times as long.
 */
export function parse_export_date(text: string): number {
  const is_date_time =
    text.length >= 16 &&
    text[4] === "-" &&
    text[7] === "-" &&
    (text[10] === " " || text[10] === "T") &&
    text[13] === ":";
  if (!is_date_time) return Date.parse(text);

  const has_seconds = text[16] === ":";
  const zone = text.slice(has_seconds ? 19 : 16);
  if (zone !== "" && zone !== " UTC" && zone !== "Z") return Date.parse(text);

  const month = two_digits(text, 5);
  const day = two_digits(text, 8);
  const hour = two_digits(text, 11);
  const minute = two_digits(text, 14);
  const second = has_seconds ? two_digits(text, 17) : 0;
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31 && hour <= 23 && minute <= 59 && second <= 60)) {
    return Number.NaN;
  }
  return Date.UTC(two_digits(text, 0) * 100 + two_digits(text, 2), month - 1, day, hour, minute, second);
}

/** When the video behind a link was uploaded, or NaN: the first half of its number is a time in seconds. */
export function get_upload_time(link: string, now: number): number {
  const video_number = /\/(?:video|photo)\/(\d{17,20})/.exec(link)?.[1];
  if (!video_number) return Number.NaN;
  const time = Math.floor(Number(video_number) / 2 ** 32) * 1000;
  return time >= FIRST_TIME && time <= now ? time : Number.NaN;
}

function two_digits(text: string, index: number) {
  const tens = text.charCodeAt(index) - 48;
  const ones = text.charCodeAt(index + 1) - 48;
  return tens >= 0 && tens <= 9 && ones >= 0 && ones <= 9 ? tens * 10 + ones : Number.NaN;
}
