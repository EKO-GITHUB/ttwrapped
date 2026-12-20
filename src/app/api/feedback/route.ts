import { get_feedback_config } from "@/lib/feedback/config";
import { MAX_IMAGE_LENGTH } from "@/lib/feedback/limits";
import { Feedback_Schema, process_feedback } from "@/lib/feedback/server";
import { open_blob } from "@/lib/habit_counts/server/counts_file";
import { get_allowed_origins } from "@/lib/schema_report/server/report_config";
import { read_json_request } from "@/lib/server/json_request";

export const maxDuration = 45;

export async function POST(request: Request) {
  const config = get_feedback_config(process.env);
  if (config.mode === "off") return answer(503, "off");
  const body = await read_json_request(request, {
    max_bytes: MAX_IMAGE_LENGTH + 16_384,
    allowed_origins: config.mode === "live" ? config.allowed_origins : get_allowed_origins(process.env, false),
    allow_utf8: true,
  });
  if ("error" in body) return answer(body.status, body.error);
  const parsed = Feedback_Schema.safeParse(body.json);
  if (!parsed.success) return answer(422, "invalid");

  try {
    const result = await process_feedback(
      parsed.data,
      config.mode === "live"
        ? {
            file: open_blob("feedback/limit.json"),
            mail: config.mail,
          }
        : null,
    );
    const statuses = { sent: 200, dry_run: 200, limited: 429, image: 422, unavailable: 503 };
    return answer(statuses[result], result);
  } catch {
    // Provider errors can contain the message or address.
  }
  return answer(503, "unavailable");
}

function answer(status: number, result: string) {
  return Response.json({ result }, { status, headers: { "Cache-Control": "no-store" } });
}
