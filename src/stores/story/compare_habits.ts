import { Habit_Counts, Scale_Id, get_step, get_step_range } from "@/lib/habit_counts/scales";
import { HABIT_VALUES } from "@/stores/story/habit_values";
import { Story_Stats } from "@/stores/story/story_types";
import totals from "./habit_totals.json";

/** The end of a scale a habit stands for: many hearts are at one end, few at the other. */
export type Habit_Scale = { scale: Scale_Id; end: "more" | "less" };

/** Written by `pnpm habits:update`. Without counts, habits are measured against the fixed limits in `CHARACTERS`. */
export const HABIT_TOTALS: { people: number; counts: Habit_Counts | null } = totals;

/** The part of all people who go further: a quarter where a habit starts to stand out, 5% where it is full. */
export const STANDS_OUT = 0.25;
export const FULL = 0.05;
const SMALLEST_SHARE = 0.001;

/** 0 where a habit starts to stand out among the people who shared their numbers, 1 where it is full. */
export function get_compared_score({ scale, end }: Habit_Scale, stats: Story_Stats, counts = HABIT_TOTALS.counts) {
  const value = HABIT_VALUES[scale](stats);
  if (!counts || value === null) return null;
  const below = get_share_below(scale, value, counts[scale]);
  const further = Math.max(SMALLEST_SHARE, end === "more" ? 1 - below : below);
  return Math.log(STANDS_OUT / further) / Math.log(STANDS_OUT / FULL);
}

/** People on the same step are taken to be spread over it evenly. */
export function get_share_below(scale: Scale_Id, value: number, counts: readonly number[]) {
  const step = get_step(scale, value);
  const lower = counts.slice(0, step).reduce((sum, count) => sum + count, 0);
  const all = counts.reduce((sum, count) => sum + count, 0);
  return (lower + (counts[step] ?? 0) * get_position(value, get_step_range(scale, step))) / all;
}

function get_position(value: number, { from, to }: { from: number; to: number }) {
  if (to === Infinity) return 0.5;
  return from === 0 ? value / to : Math.log(value / from) / Math.log(to / from);
}
