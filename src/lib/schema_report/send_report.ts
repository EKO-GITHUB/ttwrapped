import { z } from "zod";
import { format_count } from "@/lib/format";
import type { Report_Issue_Link, Report_Request, Report_Would_Create } from "./report_wire_schema";

/**
 * How one POST to /api/schema-report ended, as the UI shows it. Unlike Report_Response it also covers answers the
 * JSON contract can't express: non-JSON error pages (a Vercel WAF 403 or 429) and network failures.
 */
export type Report_Outcome =
  | { kind: "filed" | "already_known"; issues: Report_Issue_Link[]; unfiled: number }
  | { kind: "already_fixed" }
  | { kind: "dry_run"; would: Report_Would_Create[] }
  | { kind: "busy" }
  | { kind: "unavailable" }
  | { kind: "rejected" }
  | { kind: "network_error"; can_retry: boolean };

export const REPORT_ENDPOINT = "/api/schema-report";
export const REPORT_TIMEOUT_MS = 20000;

const Success_Response_Schema = z.union([
  z.object({
    result: z.enum(["filed", "already_known"]),
    issues: z.array(z.object({ section: z.string(), sections: z.array(z.string()).optional(), url: z.string() })),
    unfiled: z.number().int().min(0).optional(),
  }),
  z.object({ result: z.literal("already_fixed") }),
  z.object({
    result: z.literal("dry_run"),
    would: z.array(
      z.object({
        section: z.string(),
        sections: z.array(z.string()).optional(),
        action: z.literal("create"),
        title: z.string(),
        body: z.string(),
      }),
    ),
  }),
]);

const Error_Response_Schema = z.object({ error: z.string() });

/**
 * POSTs the report exactly as given: the consent dialog previews this same object. Makes one attempt and never
 * retries by itself. `is_retry` marks the single user-initiated retry after a network error, so a second network
 * error offers no further retry. Never logs the report.
 */
export async function send_report(report: Report_Request, is_retry: boolean): Promise<Report_Outcome> {
  const network_error: Report_Outcome = { kind: "network_error", can_retry: !is_retry };

  let response: Response;
  try {
    response = await fetch(REPORT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report),
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(REPORT_TIMEOUT_MS),
    });
  } catch {
    return network_error;
  }

  const text = await response.text().catch(() => null);
  return text === null ? network_error : read_report_response(response.status, text);
}

/** Maps a status and raw body to an outcome. Bodies are parsed defensively: WAF answers may not be JSON. */
export function read_report_response(status: number, text: string): Report_Outcome {
  const json = parse_json(text);
  if (status === 200) return read_success(json);
  if (status === 429) return { kind: "busy" };
  if (status === 403 && !Error_Response_Schema.safeParse(json).success) return { kind: "unavailable" };
  if (status >= 400 && status < 500) return { kind: "rejected" };
  return { kind: "unavailable" };
}

/** True when the server answered the report (sent, already known or fixed, or a dry run): no second send. */
export function is_report_answered(outcome: Report_Outcome): boolean {
  return ["filed", "already_known", "already_fixed", "dry_run"].includes(outcome.kind);
}

export function can_retry_report(outcome: Report_Outcome | null): boolean {
  return outcome?.kind === "network_error" && outcome.can_retry;
}

export function get_outcome_message(outcome: Report_Outcome): string {
  switch (outcome.kind) {
    case "filed":
    case "already_known":
      return outcome.unfiled > 0
        ? `Thanks, your report was sent, but ${format_count(outcome.unfiled)} of its lines couldn't be filed right now. They'll be filed when someone reports them again.`
        : "Thanks, your report was sent.";
    case "already_fixed":
      return "This has already been fixed in a newer version of TTWrapped. Reload the page and upload your file again.";
    case "dry_run":
      return "Test mode: nothing was sent.";
    case "busy":
      return "Too many reports right now. Please try again later.";
    case "unavailable":
      return "Reporting is temporarily unavailable. Please try again later.";
    case "rejected":
      return "This report couldn't be sent.";
    case "network_error":
      return "Couldn't reach the server (an ad blocker may be blocking it).";
  }
}

function read_success(json: unknown): Report_Outcome {
  const parsed = Success_Response_Schema.safeParse(json);
  if (!parsed.success) return { kind: "unavailable" };

  const body = parsed.data;
  switch (body.result) {
    case "filed":
    case "already_known":
      return {
        kind: body.result,
        issues: body.issues
          .filter((issue) => is_github_url(issue.url))
          .map((issue) => ({ ...issue, sections: issue.sections ?? [issue.section] })),
        unfiled: body.unfiled ?? 0,
      };
    case "already_fixed":
      return { kind: "already_fixed" };
    case "dry_run":
      return {
        kind: "dry_run",
        would: body.would.map((would) => ({ ...would, sections: would.sections ?? [would.section] })),
      };
  }
}

function parse_json(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function is_github_url(value: string): boolean {
  try {
    return new URL(value).origin === "https://github.com";
  } catch {
    return false;
  }
}
