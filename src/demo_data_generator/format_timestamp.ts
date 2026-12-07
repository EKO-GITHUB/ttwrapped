/** "2026-12-04 01:09:45" in UTC, as TikTok writes it. */
export function format_timestamp(date: Date | number): string {
  return new Date(date).toISOString().slice(0, 19).replace("T", " ");
}
