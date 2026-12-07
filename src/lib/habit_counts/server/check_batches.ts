import "server-only";
import { Habit_Counts, SCALES, SCALE_IDS, Scale_Id, map_scales } from "@/lib/habit_counts/scales";
import { Batch, MIN_BATCH } from "@/lib/habit_counts/server/counts_file";

/**
 * `steps`: the people are spread over the scale in another way. `before` and `now` are the parts on its lowest step.
 * `people`: fewer files have the habit in a form that is counted, so the counts are right, but stop growing. `before` and
 * `now` are the parts of all people who are on the scale.
 */
export type Shift = { kind: "steps" | "people"; from: string; scale: Scale_Id; before: number; now: number };

/** Differences below this are nothing to worry about, however many people there are. */
const SMALLEST_SHIFT = 0.1;
/** Of the Kolmogorov-Smirnov test: chance alone gets there once in 1,000 comparisons. */
const CERTAINTY = 1.95;

export function add_up(batches: readonly Batch[]): Habit_Counts {
  return map_scales((id) =>
    Array.from({ length: SCALES[id].edges.length + 1 }, (_, step) =>
      batches.reduce((sum, { counts }) => sum + (counts[id]?.[step] ?? 0), 0),
    ),
  );
}

/**
 * Batches that are unlike everybody before them. People don't change that fast, so it is TikTok's file that did, or somebody
 * sends made-up steps. This also finds what nobody can tell from a single file, such as a list that TikTok leaves empty.
 */
export function find_shifts(batches: readonly Batch[]): Shift[] {
  return batches.flatMap((batch, index) => {
    const earlier = batches.slice(0, index);
    const people = count_people(earlier);
    if (people < MIN_BATCH || batch.people < MIN_BATCH) return [];

    const [before, now] = [add_up(earlier), add_up([batch])];
    return SCALE_IDS.flatMap((scale): Shift[] => {
      const about = { from: batch.from, scale };
      const [all_before, all_now] = [count(before[scale]), count(now[scale])];
      const limit = get_limit(people, batch.people);
      if (all_before / people - all_now / batch.people > limit) {
        return [{ kind: "people", ...about, before: all_before / people, now: all_now / batch.people }];
      }
      return get_distance(before[scale], now[scale]) > get_limit(all_before, all_now)
        ? [{ kind: "steps", ...about, before: before[scale][0]! / all_before, now: now[scale][0]! / all_now }]
        : [];
    });
  });
}

export function count(steps: readonly number[]) {
  return steps.reduce((sum, people) => sum + people, 0);
}

export function count_people(batches: readonly Batch[]) {
  return batches.reduce((sum, batch) => sum + batch.people, 0);
}

/** The largest difference between the parts of both groups that are below some step. */
function get_distance(before: readonly number[], now: readonly number[]) {
  const [all_before, all_now] = [count(before), count(now)];
  let difference = 0;
  let largest = 0;
  for (const [step, people] of before.entries()) {
    difference += people / all_before - (now[step] ?? 0) / all_now;
    largest = Math.max(largest, Math.abs(difference));
  }
  return largest;
}

function get_limit(before: number, now: number) {
  return Math.max(SMALLEST_SHIFT, CERTAINTY * Math.sqrt(1 / before + 1 / now));
}
