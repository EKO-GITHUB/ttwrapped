import { localize_path } from "@/i18n/languages";
import { get_language, t } from "@/i18n/texts";
import { DOWNLOAD_PAGE } from "@/lib/file_request";
import { SITE_URL } from "@/lib/site_url";
import { Friend_Numbers, create_friend_hash } from "@/stores/story/friend_numbers";

const MINUTE = 60_000;
const REMINDER_HOUR = 18;
/** Of a line in a calendar file, without its end. */
const MOST_BYTES = 75;

export type Reminder_Wait = { hours: number } | { days: number };

/**
 * A calendar file with one event, after some hours or in the evening of a later day, local time. Whoever came through a
 * friend's link gets that link again, because the numbers in it are nowhere else.
 */
export function create_reminder(now: Date, wait: Reminder_Wait, friend: Friend_Numbers | null = null) {
  const start =
    "hours" in wait
      ? new Date(now.getTime() + wait.hours * 60 * MINUTE)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate() + wait.days, REMINDER_HOUR);
  const end = new Date(start.getTime() + 15 * MINUTE);
  const title = escape_text(t("page.reminder_title"));
  const text = escape_text(
    t("page.reminder_text", {
      download_address: DOWNLOAD_PAGE.replace("https://www.", ""),
      address: SITE_URL + localize_path(get_language(), "/") + (friend ? create_friend_hash(friend) : ""),
    }),
  );
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TTWrapped//Reminder//EN",
    "BEGIN:VEVENT",
    `UID:${now.getTime()}@ttwrapped.com`,
    `DTSTAMP:${format_time(now)}`,
    `DTSTART:${format_time(start)}`,
    `DTEND:${format_time(end)}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${text}`,
    `URL:${DOWNLOAD_PAGE}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${title}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new Blob([lines.map((line) => `${fold_line(line)}\r\n`).join("")], { type: "text/calendar;charset=utf-8" });
}

/** Without the marks that right-to-left messages have around values: calendar apps would add them to the address. */
function escape_text(text: string) {
  return text
    .replaceAll(/[\u2068\u2069]/g, "")
    .replaceAll(/[\\;,]/g, "\\$&")
    .replaceAll(/\r?\n/g, "\\n");
}

/** A long line goes on after a line break and a space. The limit is in bytes, and a character has up to four. */
function fold_line(line: string) {
  const encoder = new TextEncoder();
  let folded = "";
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > MOST_BYTES) {
      folded += "\r\n ";
      bytes = 1;
    }
    folded += character;
    bytes += size;
  }
  return folded;
}

/** "20261208T230000Z" */
function format_time(date: Date) {
  return date
    .toISOString()
    .replace(/\.\d+Z$/, "Z")
    .replaceAll(/[-:]/g, "");
}
