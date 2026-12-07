import { MAX_REPORT_BYTES } from "@/lib/schema_report/report_constants";
import {
  type Report_Item,
  Report_Request_Schema,
  type Report_Response,
  is_valid_envelope,
} from "@/lib/schema_report/report_wire_schema";
import {
  assert_walker_supports_schema,
  check_report_item,
  schema_fingerprint,
} from "@/lib/schema_report/schema_walker";
import { build_dry_run, process_report } from "@/lib/schema_report/server/process_report";
import { type Report_Mode, get_report_config } from "@/lib/schema_report/server/report_config";
import { read_json_request } from "@/lib/server/json_request";

/**
 * Opt-in schema drift reports. Accepts only a strict, value-free JSON report (see report_wire_schema.ts), re-checks
 * every item against the app's own TikTok_Data_Schema and files rows built from that schema's vocabulary as GitHub
 * issues. Never reads IP or user-agent headers, never logs the body, never echoes input.
 */
export const maxDuration = 20;

type Report_Log = {
  mode: Report_Mode | null;
  r: string;
  n: number;
  stale: number;
  gh: number | null;
  ghreq: string | null;
  at?: string;
  w?: string;
};

const is_walker_supported = check_walker_support();

export async function POST(request: Request): Promise<Response> {
  const log: Report_Log = { mode: null, r: "exception", n: 0, stale: 0, gh: null, ghreq: null };
  try {
    return await handle_report(request, log);
  } catch {
    log.r = "exception";
    log.at = "route";
    return json_response(503, { error: "unavailable" });
  } finally {
    write_log(log);
  }
}

async function handle_report(request: Request, log: Report_Log): Promise<Response> {
  const config = get_report_config();
  log.mode = config.mode;

  if (config.mode === "off") return reject(log, 503, "unavailable", "mode_off");
  if (!is_walker_supported) return reject(log, 503, "unavailable", "schema_walker_unsupported");

  const body = await read_json_request(request, {
    max_bytes: MAX_REPORT_BYTES,
    allowed_origins: config.allowed_origins,
  });
  if ("error" in body) return reject(log, body.status, body.error, body.code);

  const parsed = Report_Request_Schema.safeParse(body.json);
  if (!parsed.success) return reject(log, 422, "invalid_report", "bad_schema");
  if (!is_valid_envelope(parsed.data.items)) return reject(log, 422, "invalid_report", "bad_envelope");

  const checks = parsed.data.items.map((item) => check_report_item(item, parsed.data.schema_fp));
  if (checks.includes("invalid")) return reject(log, 422, "invalid_report", "bad_item");

  const accepted: Report_Item[] = parsed.data.items.filter((_, index) => checks[index] === "valid");
  log.n = accepted.length;
  log.stale = parsed.data.items.length - accepted.length;

  if (!accepted.length) {
    log.r = "already_fixed";
    return json_response(200, { result: "already_fixed" });
  }

  if (config.mode === "dry_run") {
    log.r = "dry_run";
    return json_response(200, { result: "dry_run", would: build_dry_run(accepted, config.build, Date.now()) });
  }

  if (!config.github) return reject(log, 503, "unavailable", "mode_off");
  const outcome = await process_report(accepted, config.github);
  log.r = outcome.log.r;
  log.gh = outcome.log.gh;
  log.ghreq = outcome.log.ghreq;
  if (outcome.log.at) log.at = outcome.log.at;
  if (outcome.log.w) log.w = outcome.log.w;
  return json_response(outcome.http_status, outcome.response, outcome.retry_after_s);
}

function check_walker_support(): boolean {
  try {
    assert_walker_supports_schema();
    schema_fingerprint();
    return true;
  } catch {
    return false;
  }
}

function reject(
  log: Report_Log,
  status: 400 | 403 | 413 | 415 | 422 | 503,
  error: "bad_request" | "forbidden" | "too_large" | "unsupported_media_type" | "invalid_report" | "unavailable",
  code: string,
): Response {
  log.r = code;
  return json_response(status, { error });
}

function json_response(status: number, body: Report_Response, retry_after_s: number | null = null): Response {
  const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  if (retry_after_s !== null) headers.set("Retry-After", String(retry_after_s));
  return Response.json(body, { status, headers });
}

/** One line per request with fixed codes and counts only: never the body, headers, IP, tokens or Zod errors. */
function write_log(log: Report_Log) {
  const line = JSON.stringify(log);
  const is_error = log.r === "exception" || log.r === "schema_walker_unsupported" || log.w === "gh_label_missing";
  if (is_error) console.error("schema_report", line);
  else console.info("schema_report", line);
}
