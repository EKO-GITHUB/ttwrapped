import { z } from "zod";

/** The edge between none and anything at all. Nobody could tell how many of a lowest step have none, which is often most. */
export const ANY = Number.MIN_VALUE;

/**
 * What people can share about their habits: a step on each of these, never the number itself. The edges say where one step
 * ends and the next begins; the first step starts at 0, the last has no end. They never change, because the people counted so
 * far would be on other steps: give a scale with other edges another name. The words are in `describe_step.ts`, because the
 * server has no use for them.
 */
export const SCALES = {
  likes: { unit: "videos", edges: one_in(1000, 500, 200, 100, 50, 30, 20, 12, 8, 5, 3, 2) },
  pace: { unit: "seconds", edges: [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30, 45] },
  comments: { unit: "videos", edges: one_in(50_000, 20_000, 10_000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10) },
  sent: { unit: "videos", edges: one_in(5000, 1000, 500, 200, 100, 50, 30, 20, 12, 8, 5) },
  received: { unit: "week", edges: [ANY, 0.2, 0.5, 1, 2, 5, 10, 20, 40, 80, 160] },
  saves: { unit: "videos", edges: one_in(5000, 2000, 1000, 500, 200, 100, 50, 25, 12, 6) },
  new_videos: { unit: "percent", edges: [5, 10, 15, 20, 25, 30, 40, 50, 60, 75] },
  old_videos: { unit: "percent", edges: [1, 2, 4, 6, 10, 15, 20, 30, 50] },
  searches: { unit: "day", edges: [ANY, 0.1, 0.2, 0.5, 1, 2, 3, 5, 8, 12, 20, 40] },
  posts: { unit: "month", edges: [ANY, 0.2, 0.5, 1, 2, 4, 8, 15, 30, 60] },
} as const satisfies Record<string, { unit: string; edges: readonly number[] }>;

export type Scale_Id = keyof typeof SCALES;
export type Habit_Steps = Partial<Record<Scale_Id, number>>;
/** How many people are on each step. */
export type Habit_Counts = Record<Scale_Id, number[]>;

export const SCALE_IDS = Object.keys(SCALES) as Scale_Id[];
/** On every scale, before anybody is compared with them or the counts are published. */
export const MIN_PEOPLE = 500;

/** The whole body of a POST to /api/habit-counts. */
export const Habit_Share_Schema = z.strictObject({
  steps: z
    .strictObject(map_scales((id) => z.number().int().min(0).max(SCALES[id].edges.length).optional()))
    .refine((steps) => Object.keys(steps).length > 0),
});

export type Habit_Share = { steps: Habit_Steps };

export const Habit_Counts_Schema = z.strictObject(
  map_scales((id) => z.array(z.number().int().min(0)).length(SCALES[id].edges.length + 1)),
);

export function get_step(id: Scale_Id, value: number) {
  return SCALES[id].edges.filter((edge) => value >= edge).length;
}

export function get_step_range(id: Scale_Id, step: number): { from: number; to: number } {
  const edges: readonly number[] = SCALES[id].edges;
  const from = edges[step - 1] ?? 0;
  return { from: from === ANY ? 0 : from, to: edges[step] ?? Infinity };
}

export function map_scales<Value>(get_value: (id: Scale_Id) => Value) {
  return Object.fromEntries(SCALE_IDS.map((id) => [id, get_value(id)])) as Record<Scale_Id, Value>;
}

function one_in(...videos: number[]): readonly number[] {
  return [ANY, ...videos.map((count) => 1 / count)];
}
