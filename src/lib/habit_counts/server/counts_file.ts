import { BlobError, BlobPreconditionFailedError, get, put } from "@vercel/blob";
import "server-only";
import { z } from "zod";
import { Habit_Steps, SCALES, SCALE_IDS } from "@/lib/habit_counts/scales";

/** One text file that is only overwritten when nobody else did since it was read. */
export type Counts_File = {
  read: () => Promise<{ text: string; version: string } | null>;
  /** False when the file has changed. `version` is null for a file that shouldn't exist yet. */
  write: (text: string, version: string | null) => Promise<boolean>;
};

export type Count_Result = "counted" | "full" | "busy";

const Batch_Schema = z.strictObject({
  /** The month it was begun, in UTC. */
  from: z.string().regex(/^\d{4}-\d\d$/),
  people: z.number().int().min(0),
  /** How many people are on each step, by scale. Scales the app no longer has stay. */
  counts: z.record(z.string(), z.array(z.number().int().min(0))),
});

const Counts_File_Schema = z.strictObject({
  /** The last day somebody shared, in UTC, and how many did. Only for the limit. */
  day: z.string(),
  people_on_day: z.number().int().min(0),
  batches: z.array(Batch_Schema),
});

export type Batch = z.infer<typeof Batch_Schema>;

/**
 * Keeps made-up steps from drowning real ones, and the costs small: each person is an upload. Vercel's free plan stops a store
 * after 2,000 uploads a month, so there it would have to be 60.
 */
export const MAX_PEOPLE_PER_DAY = 1000;
/** A new month only begins a new batch when the one before has this many. */
export const MIN_BATCH = 100;
const MAX_ATTEMPTS = 4;
const LONGEST_WAIT = 400;
const TIMEOUT = 10_000;

let full_day: string | null = null;

/**
 * Adds one person to the step they are on, scale by scale. Their steps are never saved together. The counts are in batches of
 * about a month, so that one can be left out after TikTok changed its file or somebody sent made-up steps. A finished batch
 * always has many people: one with a single person would be that person's steps.
 */
export async function add_to_counts(file: Counts_File, steps: Habit_Steps, now: Date): Promise<Count_Result> {
  const day = now.toISOString().slice(0, 10);
  if (full_day === day) return "full";

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, Math.random() * LONGEST_WAIT));
    const current = await file.read();
    const content = current ? parse_counts(current.text) : { day: "", people_on_day: 0, batches: [] };
    const people_on_day = content.day === day ? content.people_on_day : 0;
    if (people_on_day >= MAX_PEOPLE_PER_DAY) {
      full_day = day;
      return "full";
    }

    add_person(content.batches, steps, day.slice(0, 7));
    const next = { day, people_on_day: people_on_day + 1, batches: content.batches };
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
        // For a new file that exists by now, the library has only its general error. The others are its subclasses.
        const is_taken = version === null && error instanceof BlobError && error.constructor === BlobError;
        if (is_taken || error instanceof BlobPreconditionFailedError) return false;
        throw error;
      }
    },
  };
}

function add_person(batches: Batch[], steps: Habit_Steps, month: string) {
  let batch = batches.at(-1);
  if (!batch || (batch.from !== month && batch.people >= MIN_BATCH)) {
    batch = { from: month, people: 0, counts: {} };
    batches.push(batch);
  }
  batch.people += 1;
  for (const id of SCALE_IDS) {
    const step = steps[id];
    if (step === undefined) continue;
    const size = SCALES[id].edges.length + 1;
    const counts = (batch.counts[id] ??= Array<number>(size).fill(0));
    if (counts.length !== size) throw new Error(`${id} was counted with other edges`);
    counts[step]! += 1;
  }
}
