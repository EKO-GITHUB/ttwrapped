import { Habit_Share_Schema } from "@/lib/habit_counts/scales";
import { get_counts_config } from "@/lib/habit_counts/server/counts_config";
import { add_to_counts, open_blob } from "@/lib/habit_counts/server/counts_file";
import { read_json_request } from "@/lib/server/json_request";

/** Opt-in: counts how far people go with each habit. Saves only how many people are on each step (see counts_file.ts). */
export const maxDuration = 30;

const MAX_BYTES = 1024;

export async function POST(request: Request): Promise<Response> {
  const config = get_counts_config();
  const answer = (status: number, result: string, code = result) => {
    // Fixed codes only: never what was sent, headers or errors, which could quote it.
    console.info("habit_counts", JSON.stringify({ mode: config.mode, r: code }));
    return Response.json(
      { result },
      { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
    );
  };

  if (config.mode === "off") return answer(503, "unavailable", "mode_off");
  const body = await read_json_request(request, { max_bytes: MAX_BYTES, allowed_origins: config.allowed_origins });
  if ("error" in body) return answer(body.status, body.error, body.code);
  const share = Habit_Share_Schema.safeParse(body.json);
  if (!share.success) return answer(422, "invalid");
  if (config.mode === "dry_run") return answer(200, "dry_run");

  try {
    const result = await add_to_counts(open_blob(config.path), share.data.steps, new Date());
    return answer(result === "counted" ? 200 : result === "full" ? 429 : 503, result);
  } catch {
    return answer(503, "unavailable", "store_failed");
  }
}
