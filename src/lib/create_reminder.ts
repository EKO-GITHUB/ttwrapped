const MINUTE = 60_000;
const REMINDER_HOUR = 18;

export type Reminder_Wait = { hours: number } | { days: number };

/** A calendar file with one event, after some hours or in the evening of a later day, local time. */
export function create_reminder(now: Date, wait: Reminder_Wait) {
  const start =
    "hours" in wait
      ? new Date(now.getTime() + wait.hours * 60 * MINUTE)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate() + wait.days, REMINDER_HOUR);
  const end = new Date(start.getTime() + 15 * MINUTE);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TTWrapped//Reminder//EN",
    "BEGIN:VEVENT",
    `UID:${now.getTime()}@ttwrapped.com`,
    `DTSTAMP:${format_time(now)}`,
    `DTSTART:${format_time(start)}`,
    `DTEND:${format_time(end)}`,
    "SUMMARY:Your TikTok file may be ready",
    "DESCRIPTION:Download it at tiktok.com/setting/download-your-data within 4",
    "  days\\, then open it on https://ttwrapped.com",
    "URL:https://www.tiktok.com/setting/download-your-data",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Your TikTok file may be ready",
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new Blob([lines.map((line) => `${line}\r\n`).join("")], { type: "text/calendar" });
}

/** "20261208T230000Z" */
function format_time(date: Date) {
  return date
    .toISOString()
    .replace(/\.\d+Z$/, "Z")
    .replaceAll(/[-:]/g, "");
}
