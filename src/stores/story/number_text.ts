import { format_count, pluralize } from "@/lib/format";
import { Watch_Facts } from "@/stores/story/story_types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Shares `total` out in whole numbers that add up exactly: largest remainder first, the earlier one on a tie. */
export function share_out(values: readonly number[], total: number): number[] {
  const sum = values.reduce((a, b) => a + b, 0);
  if (sum === 0) return values.map(() => 0);

  const exact = values.map((value) => (value / sum) * total);
  const shares = exact.map(Math.floor);
  const by_remainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  const left = total - shares.reduce((a, b) => a + b, 0);
  for (const { index } of by_remainder.slice(0, left)) shares[index]! += 1;
  return shares;
}

/** The n of "1 in n", in tens from 100 on. */
export function round_ratio(ratio: number) {
  return ratio >= 100 ? Math.round(ratio / 10) * 10 : Math.round(ratio);
}

/** How many of 10 when a ratio is too low for "1 in n", otherwise null. */
export function get_tenths(ratio: number) {
  if (ratio >= 4) return null;
  return ratio <= 1 ? 10 : Math.min(9, Math.round(10 / ratio));
}

/** "1 in 15", or "6 in 10" when it is more than one in four. */
export function format_ratio(ratio: number) {
  const tenths = get_tenths(ratio);
  return tenths === null ? `1 in ${format_count(round_ratio(ratio))}` : `${tenths} in 10`;
}

export function round_minutes(minutes: number) {
  const step = minutes < 60 ? 5 : minutes < 180 ? 15 : 30;
  return Math.round(minutes / step) * step;
}

/** "45 min", "2 h", "2 h 15 min". */
export function format_minutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function round_hours(hours: number) {
  const step = hours < 10 ? 1 : hours < 100 ? 5 : hours < 1000 ? 10 : 50;
  return Math.round(hours / step) * step;
}

/** "minutes old", "6 days old", "3 years old". */
export function format_age(age: number) {
  const days = age / DAY;
  if (age < HOUR) return "minutes old";
  if (age < 47.5 * HOUR) return `${pluralize(Math.round(age / HOUR), "hour", "hours")} old`;
  if (days < 30.5) return `${pluralize(Math.round(days), "day", "days")} old`;
  if (days < 84) return `${pluralize(Math.round(days / 7), "week", "weeks")} old`;
  if (days < 730) return `${pluralize(Math.round(days / 30.4375), "month", "months")} old`;
  return `${pluralize(Math.round(days / 365.25), "year", "years")} old`;
}

export type Landmark_Id = "door" | "giraffe" | "statue_of_liberty" | "eiffel_tower" | "mount_everest";

const PHONE_SCREEN_HEIGHT = 0.14;

const LANDMARKS: { id: Landmark_Id; plural: string; height: number }[] = [
  { id: "door", plural: "doors", height: 2 },
  { id: "giraffe", plural: "giraffes", height: 5 },
  { id: "statue_of_liberty", plural: "Statues of Liberty", height: 93 },
  { id: "eiffel_tower", plural: "Eiffel Towers", height: 330 },
  { id: "mount_everest", plural: "Mount Everests", height: 8849 },
];

/** The tallest landmark that still leaves the stack of phone screens clearly taller. */
export function get_landmark(video_count: number) {
  const stack_height = video_count * PHONE_SCREEN_HEIGHT;
  const landmark = LANDMARKS.findLast(({ height }) => height <= 0.82 * stack_height) ?? LANDMARKS[0]!;
  const times = stack_height / landmark.height;
  const times_text = times >= 10 ? format_count(Math.round(times)) : String(Math.round(times * 10) / 10);
  return { id: landmark.id, share_of_stack: landmark.height / stack_height, text: `${times_text} ${landmark.plural}` };
}

/** Videos in one block of the feed's stack. */
export function get_block_unit(video_count: number) {
  return [10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((unit) => video_count / unit <= 42) ?? 10_000;
}

/** Videos in one tile of "1 in n". */
export function get_tile_unit(count: number) {
  return [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((unit) => count / unit <= 1200) ?? 5000;
}

/** Things in one bubble or heart, so that the largest pile has 36 at most. */
export function get_pile_unit(count: number) {
  for (let power = 1; ; power *= 10) {
    for (const factor of [1, 2, 5]) if (count / (factor * power) <= 36) return factor * power;
  }
}

/**
 * Three answers to "how long?": the real one and others that are half, double or further away, so they stay wrong
 * however the estimate is made. The real one's place depends on the file. Null when the values get too small or large.
 */
export function get_time_options({ count, minutes_per_day }: Watch_Facts): number[] | null {
  const real = round_minutes(minutes_per_day);
  const factor_sets = [
    [1, 2, 4],
    [0.5, 1, 2],
    [0.25, 0.5, 1],
  ];
  for (let attempt = 0; attempt < factor_sets.length; attempt += 1) {
    const factors = factor_sets[(count + attempt) % factor_sets.length]!;
    const options = factors.map((factor) => (factor === 1 ? real : round_minutes(real * factor)));
    const is_in_range = options.every((option) => option >= 5 && option <= 600);
    if (is_in_range && new Set(options).size === options.length) return options;
  }
  return null;
}
