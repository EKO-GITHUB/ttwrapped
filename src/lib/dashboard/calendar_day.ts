const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A local calendar day as the number of days since 1970-01-01. Days are numbered by their date, not by dividing the
 * time, so a day of 23 or 25 hours (a clock change) still counts as one. Days of watching have the same numbers but run
 * from 5 AM to 5 AM: use `get_story_day` for them.
 */
export function to_day(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

/** "2026-09-12" */
export function day_to_iso(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** The date of a numbered day, as its midnight in the visitor's time zone. */
export function day_to_date(day: number): Date {
  const utc = new Date(day * DAY_MS);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
}
