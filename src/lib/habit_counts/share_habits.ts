import { Habit_Share } from "@/lib/habit_counts/scales";

export type Share_Outcome = "counted" | "dry_run" | "full" | "unavailable" | "network_error";

const TIMEOUT = 30_000;

/** Sends exactly what the dialog shows, once. */
export async function share_habits(share: Habit_Share): Promise<Share_Outcome> {
  try {
    const response = await fetch("/api/habit-counts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(share),
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT),
    });
    return read_outcome(await response.text());
  } catch {
    return "network_error";
  }
}

/** Vercel's firewall answers with a page of its own. */
function read_outcome(text: string): Share_Outcome {
  const result = /^\{"result":"(counted|dry_run|full)"\}$/.exec(text)?.[1];
  return (result as Share_Outcome | undefined) ?? "unavailable";
}

export function is_shared(outcome: Share_Outcome | "sending" | null) {
  return outcome === "counted" || outcome === "dry_run";
}

export function is_sharing_enabled() {
  return process.env.NEXT_PUBLIC_HABIT_COUNTS_ENABLED === "1" || process.env.NODE_ENV === "development";
}
