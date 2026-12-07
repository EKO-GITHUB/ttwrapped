import { BlobError, BlobPreconditionFailedError, get, put } from "@vercel/blob";
import "server-only";
import { z } from "zod";
import { Habit_Counts_Schema, Habit_Steps, SCALES, SCALE_IDS, map_scales } from "@/lib/habit_counts/scales";

/** One text file that is only overwritten when nobody else did since it was read. */
export type Counts_File = {
  read: () => Promise<{ text: string; version: string } | null>;
  /** False when the file has changed. `version` is null for a file that shouldn't exist yet. */
  write: (text: string, version: string | null) => Promise<boolean>;
};

export type Count_Result = "counted" | "full" | "busy";

const Counts_File_Schema = z.strictObject({
  people: z.number().int().min(0),
  /** The last day somebody shared, in UTC, and how many did. Only for the limit. */
  day: z.string(),
  people_on_day: z.number().int().min(0),
  counts: Habit_Counts_Schema,
});

/** Each one is an upload, and Vercel's free plan stops a store after 2,000 uploads a month. */
export const MAX_PEOPLE_PER_DAY = 60;
const MAX_ATTEMPTS = 4;
const LONGEST_WAIT = 400;
const TIMEOUT = 10_000;

let full_day: string | null = null;

/**
 * Adds one person to the step they are on, scale by scale. Their steps are never saved together, and there is one file for
 * all time instead of one a day or month, because the file of a day with a single person would be that person's steps.
 */
export async function add_to_counts(file: Counts_File, steps: Habit_Steps, now: Date): Promise<Count_Result> {
  const day = now.toISOString().slice(0, 10);
  if (full_day === day) return "full";

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, Math.random() * LONGEST_WAIT));
    const current = await file.read();
    const content = current ? parse_counts(current.text) : create_counts();
    const people_on_day = content.day === day ? content.people_on_day : 0;
    if (people_on_day >= MAX_PEOPLE_PER_DAY) {
      full_day = day;
      return "full";
    }

    for (const id of SCALE_IDS) {
      const step = steps[id];
      if (step !== undefined) content.counts[id][step]! += 1;
    }
    const next = { ...content, people: content.people + 1, day, people_on_day: people_on_day + 1 };
    if (await file.write(JSON.stringify(next), current?.version ?? null)) return "counted";
  }
  return "busy";
}

/** Throws for a file in another format, so that it is never overwritten. */
export function parse_counts(text: string) {
  return Counts_File_Schema.parse(JSON.parse(text));
}

export function open_blob(path: string): Counts_File {
  return {
    read: async () => {
      const result = await get(path, { access: "private", useCache: false, abortSignal: AbortSignal.timeout(TIMEOUT) });
      if (!result?.stream) return null;
      // A compressed answer has a weak version of the ETag, which `ifMatch` never accepts.
      return { text: await new Response(result.stream).text(), version: result.blob.etag.replace(/^W\//, "") };
    },
    write: async (text, version) => {
      try {
        await put(path, text, {
          access: "private",
          contentType: "application/json",
          abortSignal: AbortSignal.timeout(TIMEOUT),
          ...(version === null ? {} : { allowOverwrite: true, ifMatch: version }),
        });
        return true;
      } catch (error) {
        // The library has no error of its own for a new file that exists by now. Reading it again finds out.
        if (error instanceof BlobPreconditionFailedError || (version === null && error instanceof BlobError))
          return false;
        throw error;
      }
    },
  };
}

function create_counts(): z.infer<typeof Counts_File_Schema> {
  return {
    people: 0,
    day: "",
    people_on_day: 0,
    counts: map_scales((id) => Array(SCALES[id].edges.length + 1).fill(0)),
  };
}
