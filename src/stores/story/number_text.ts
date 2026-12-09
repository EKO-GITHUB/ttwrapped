import { t } from "@/i18n/texts";
import { Like_Facts, Watch_Facts } from "@/stores/story/story_types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const TENTHS_OPTIONS = [
  [3, 6, 9],
  [4, 7, 10],
  [3, 5, 8],
];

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

/** The {kind} and {count} of messages that say "1 in 15", or "6 in 10" when it is more than one in four. */
export function get_ratio_values(ratio: number) {
  const tenths = get_tenths(ratio);
  return tenths === null ? { kind: "one_in", count: round_ratio(ratio) } : { kind: "tenths", count: tenths };
}

/** No more exact than `format_ratio` says it. */
export function round_to_shown_ratio(ratio: number) {
  const tenths = get_tenths(ratio);
  return tenths === null ? round_ratio(ratio) : Math.round(1000 / tenths) / 100;
}

/** The ratio alone, as a value beside a label. */
export function format_ratio(ratio: number) {
  return t("story.ratio", get_ratio_values(ratio));
}

export function round_minutes(minutes: number) {
  const step = minutes < 60 ? 5 : minutes < 180 ? 15 : 30;
  return Math.round(minutes / step) * step;
}

export function round_hours(hours: number) {
  const step = hours < 10 ? 1 : hours < 100 ? 5 : hours < 1000 ? 10 : 50;
  return Math.round(hours / step) * step;
}

const AGE_UNITS = [
  { id: "years", size: 365.25 * DAY, from: 730 * DAY },
  { id: "months", size: 30.4375 * DAY, from: 84 * DAY },
  { id: "weeks", size: 7 * DAY, from: 30.5 * DAY },
  { id: "days", size: DAY, from: 47.5 * HOUR },
  { id: "hours", size: HOUR, from: HOUR },
] as const;

/** "minutes old", "6 days old", "3 years old". */
export function format_age(age: number) {
  const unit = AGE_UNITS.find(({ from }) => age >= from);
  return unit ? t(`story.video_age_${unit.id}`, { count: Math.round(age / unit.size) }) : t("story.video_age_minutes");
}

/** In whole hours, no more exact than `format_age` says it. */
export function round_age_to_hours(age: number) {
  const index = AGE_UNITS.findIndex(({ from }) => age >= from);
  const unit = AGE_UNITS[index];
  if (!unit) return 0;
  const rounded = Math.round(age / unit.size) * unit.size;
  const longest = (AGE_UNITS[index - 1]?.from ?? Infinity) - HOUR;
  return Math.round(Math.min(Math.max(rounded, unit.from), longest) / HOUR);
}

export type Landmark_Id = "door" | "giraffe" | "statue_of_liberty" | "eiffel_tower" | "mount_everest";

const PHONE_SCREEN_HEIGHT = 0.14;

const LANDMARKS: { id: Landmark_Id; height: number }[] = [
  { id: "door", height: 2 },
  { id: "giraffe", height: 5 },
  { id: "statue_of_liberty", height: 93 },
  { id: "eiffel_tower", height: 330 },
  { id: "mount_everest", height: 8849 },
];

/** The tallest landmark that still leaves the stack of phone screens clearly taller, and how many of it the stack is. */
export function get_landmark(video_count: number) {
  const stack_height = video_count * PHONE_SCREEN_HEIGHT;
  const { id, height } = LANDMARKS.findLast((landmark) => landmark.height <= 0.82 * stack_height) ?? LANDMARKS[0]!;
  const times = stack_height / height;
  return {
    id,
    share_of_stack: height / stack_height,
    times: times >= 10 ? Math.round(times) : Math.round(times * 10) / 10,
  };
}

/**
 * How tall the stack is drawn. It has its side of the picture to itself, but the landmark stands below the text: when it would
 * reach that, both are smaller.
 */
export function fit_stack(share_of_stack: number, picture_height: number, room_below_text: number) {
  const height = Math.min(picture_height, (0.95 * room_below_text) / share_of_stack);
  return Math.max(0.2 * picture_height, height);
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

/** Three answers to "how long?". */
export function get_time_options({ count, minutes_per_day }: Watch_Facts) {
  return get_options(round_minutes(minutes_per_day), count, round_minutes, { min: 5, max: 600 });
}

/** Three answers to "how many get a heart?", as ratios: all of them are said as "1 in n" or all as "n in 10". */
export function get_like_options({ count, ratio }: Like_Facts) {
  if (ratio === null) return null;
  const tenths = get_tenths(ratio);
  if (tenths === null) return get_options(round_ratio(ratio), count, round_ratio, { min: 4, max: 10_000 });
  return TENTHS_OPTIONS.find((options) => options.includes(tenths))?.map((option) => 10 / option) ?? null;
}

/**
 * The real value and others that are half, double or further away, so they stay wrong however an estimate is made. The real
 * one's place depends on the file. Null when the values get too small or large.
 */
function get_options(
  real: number,
  seed: number,
  round: (value: number) => number,
  { min, max }: { min: number; max: number },
): number[] | null {
  const factor_sets = [
    [1, 2, 4],
    [0.5, 1, 2],
    [0.25, 0.5, 1],
  ];
  for (let attempt = 0; attempt < factor_sets.length; attempt += 1) {
    const factors = factor_sets[(seed + attempt) % factor_sets.length]!;
    const options = factors.map((factor) => (factor === 1 ? real : round(real * factor)));
    const is_in_range = options.every((option) => option >= min && option <= max);
    if (is_in_range && new Set(options).size === options.length) return options;
  }
  return null;
}
