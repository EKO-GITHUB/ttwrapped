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
  if (!is_json_content_type(request.headers.get("content-type"))) {
    return reject(log, 415, "unsupported_media_type", "bad_content_type");
  }
  if (!is_allowed_origin(request.headers, config.allowed_origins)) return reject(log, 403, "forbidden", "bad_origin");

  const declared_length = request.headers.get("content-length");
  if (declared_length !== null && !/^\d{1,12}$/.test(declared_length.trim())) {
    return reject(log, 400, "bad_request", "bad_length");
  }
  if (declared_length !== null && Number(declared_length) > MAX_REPORT_BYTES) {
    return reject(log, 413, "too_large", "too_large");
  }

  const body = await read_limited_body(request, MAX_REPORT_BYTES);
  if (body === "too_large") return reject(log, 413, "too_large", "too_large");
  if (body === "unreadable") return reject(log, 400, "bad_request", "unreadable_body");
  if (!body.every((byte) => byte < 0x80)) return reject(log, 400, "bad_request", "non_ascii");

  const json = parse_json(body);
  if (json === undefined) return reject(log, 400, "bad_request", "bad_json");

  const parsed = Report_Request_Schema.safeParse(json);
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

/** Exactly application/json; a charset parameter, if present, must be utf-8. Blocks text/plain form CSRF. */
function is_json_content_type(value: string | null): boolean {
  if (!value) return false;
  const [media_type = "", ...parameters] = value.split(";");
  if (media_type.trim().toLowerCase() !== "application/json") return false;
  return parameters.every((parameter) => {
    const [name = "", ...rest] = parameter.split("=");
    if (name.trim().toLowerCase() !== "charset") return true;
    return (
      rest
        .join("=")
        .trim()
        .replace(/^"(.*)"$/, "$1")
        .toLowerCase() === "utf-8"
    );
  });
}

function is_allowed_origin(headers: Headers, allowed_origins: ReadonlySet<string>): boolean {
  const origin = headers.get("origin");
  if (!origin || !allowed_origins.has(origin)) return false;
  const fetch_site = headers.get("sec-fetch-site");
  return fetch_site === null || fetch_site === "same-origin";
}

/** Reads the body while counting bytes, so a chunked body without Content-Length is capped too. */
async function read_limited_body(
  request: Request,
  max_bytes: number,
): Promise<Uint8Array | "too_large" | "unreadable"> {
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > max_bytes) {
        await reader.cancel().catch(() => undefined);
        return "too_large";
      }
      chunks.push(value);
    }
  } catch {
    return "unreadable";
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function parse_json(body: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
  } catch {
    return undefined;
  }
}

/** One line per request with fixed codes and counts only: never the body, headers, IP, tokens or Zod errors. */
function write_log(log: Report_Log) {
  const line = JSON.stringify(log);
  const is_error = log.r === "exception" || log.r === "schema_walker_unsupported" || log.w === "gh_label_missing";
  if (is_error) console.error("schema_report", line);
  else console.info("schema_report", line);
}
