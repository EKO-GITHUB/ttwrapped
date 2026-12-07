import { format_count } from "@/lib/format";
import { Habit_Counts, Scale_Id, get_step, get_step_range } from "@/lib/habit_counts/scales";
import { HABIT_VALUES } from "@/stores/story/habit_values";
import { Story_Stats } from "@/stores/story/story_types";
import totals from "./habit_totals.json";

/** The end of a scale a habit stands for: many hearts are at one end, few at the other. */
export type Habit_Scale = { scale: Scale_Id; end: "more" | "less" };

/** Written by `pnpm habits:update`. Without counts, habits are measured against the fixed limits in `CHARACTERS`. */
export const HABIT_TOTALS: { people: number; counts: Habit_Counts | null } = totals;

/** The part of all people who go further: a quarter where a habit starts to stand out, 5% where it is full. */
const STANDS_OUT = 0.25;
const FULL = 0.05;
const SMALLEST_SHARE = 0.001;

export function describe_bars({ counts } = HABIT_TOTALS) {
  return counts
    ? "Among people who shared their numbers, three bars are the top quarter, five the top 5%."
    : "Three bars stand out, five are as strong as it gets.";
}

export function describe_comparison({ people, counts } = HABIT_TOTALS) {
  return counts
    ? `The bars compare you with ${format_count(people)} people who shared how far they go. With three bars, at most a quarter of them go further than you, with five at most 1 in 20. They use TTWrapped and chose to share, so they don't stand for everybody.`
    : "Every habit has fixed limits: a heart for 1 in 10 videos is three bars for “Generous with hearts”, 4 in 10 is five. So the bars say how far you go, not whether others go further.";
}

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
