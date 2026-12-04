import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, test } from "node:test";
import { POST } from "@/app/api/schema-report/route";
import { SECTION_NAMES } from "@/lib/schema_report/report_constants";
import type { Report_Item, Report_Request } from "@/lib/schema_report/report_wire_schema";
import { schema_fingerprint } from "@/lib/schema_report/schema_walker";

const ORIGIN = "http://localhost:3000";
const ENV_KEYS = [
  "VERCEL_ENV",
  "VERCEL_URL",
  "VERCEL_BRANCH_URL",
  "VERCEL_GIT_COMMIT_SHA",
  "SCHEMA_REPORT_LIVE",
  "SCHEMA_REPORT_ALLOWED_ORIGINS",
  "SCHEMA_REPORT_GH_REPO",
  "SCHEMA_REPORT_GH_TOKEN",
  "SCHEMA_REPORT_GH_BOT_LOGIN",
];

const VALID_ITEMS: [Report_Item, Report_Item, Report_Item] = [
  { kind: "missing_section", section: "Comment", received: "undefined" },
  { kind: "unknown_key", section: "Your Activity", path: ["Follower"], count: 2 },
  {
    kind: "invalid_subsection",
    section: "Your Activity",
    path: ["Watch History", "VideoList", "[]", "Date"],
    received: "number",
  },
];

let logs: { level: string; line: string }[] = [];
const original_console = { info: console.info, error: console.error };
const original_fetch = globalThis.fetch;
const saved_env: Record<string, string | undefined> = {};

before(() => {
  for (const key of ENV_KEYS) saved_env[key] = process.env[key];
  globalThis.fetch = () => Promise.reject(new Error("dry-run must not use the network"));
});

after(() => {
  for (const key of ENV_KEYS) set_env(key, saved_env[key]);
  globalThis.fetch = original_fetch;
});

beforeEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
  logs = [];
  console.info = (...args: unknown[]) => logs.push({ level: "info", line: args.join(" ") });
  console.error = (...args: unknown[]) => logs.push({ level: "error", line: args.join(" ") });
});

afterEach(() => {
  console.info = original_console.info;
  console.error = original_console.error;
});

describe("POST /api/schema-report in dry-run mode", () => {
  test("accepts a valid report and returns the would-be issue, holding every line, without network access", async () => {
    const response = await POST(make_request(report(VALID_ITEMS)));
    const body = await response.json();

    assert.equal(response.status, 200);
    assert_safe_headers(response);
    assert.equal(body.result, "dry_run");
    assert.equal(body.would.length, 1);
    assert.equal(body.would[0].section, "comment");
    assert.deepEqual(body.would[0].sections, ["comment", "your-activity"]);
    assert.equal(body.would[0].action, "create");
    assert.equal(body.would[0].title, "Schema drift: Comment, Your Activity");
    assert.ok(body.would[0].body.startsWith("<!-- ttwrapped:schema-drift:v2 sections=comment,your-activity -->"));
    assert.ok(body.would[0].body.includes("Comment: section missing"));
    assert.ok(body.would[0].body.includes("Your Activity > Follower: 2 unrecognised fields"));
    assert.ok(body.would[0].body.includes("Your Activity > Watch History > VideoList > [] > Date: expected string"));
    assert.ok(body.would[0].body.includes("- Builds: dev"));

    assert.equal(logs.length, 1);
    assert.equal(
      first_log_line(),
      `schema_report {"mode":"dry_run","r":"dry_run","n":3,"stale":0,"gh":null,"ghreq":null}`,
    );
  });

  test("accepts charset=utf-8 and Sec-Fetch-Site: same-origin", async () => {
    const response = await POST(
      make_request(report(VALID_ITEMS), {
        "content-type": "application/json; charset=UTF-8",
        "sec-fetch-site": "same-origin",
      }),
    );
    assert.equal(response.status, 200);
  });

  test("answers already_fixed when every item is stale", async () => {
    const stale = { ...report([VALID_ITEMS[1]]), schema_fp: "0000000000000000" };
    const response = await POST(make_request(stale));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { result: "already_fixed" });
    assert.match(first_log_line(), /"r":"already_fixed","n":0,"stale":1/);
  });

  test("drops stale items and keeps the rest", async () => {
    const mixed = { ...report(VALID_ITEMS), schema_fp: "0000000000000000" };
    const response = await POST(make_request(mixed));
    assert.equal(response.status, 200);
    assert.match(first_log_line(), /"n":2,"stale":1/);
  });

  const rejections: [string, () => Request, number, string, string][] = [
    [
      "Content-Type text/plain",
      () => make_request(report(VALID_ITEMS), { "content-type": "text/plain" }),
      415,
      "unsupported_media_type",
      "bad_content_type",
    ],
    [
      "a form-style Content-Type",
      () => make_request(report(VALID_ITEMS), { "content-type": "application/x-www-form-urlencoded" }),
      415,
      "unsupported_media_type",
      "bad_content_type",
    ],
    [
      "charset other than utf-8",
      () => make_request(report(VALID_ITEMS), { "content-type": "application/json; charset=utf-16" }),
      415,
      "unsupported_media_type",
      "bad_content_type",
    ],
    [
      "a missing Content-Type",
      () => make_request(report(VALID_ITEMS), { "content-type": "" }),
      415,
      "unsupported_media_type",
      "bad_content_type",
    ],
    [
      "a foreign Origin",
      () => make_request(report(VALID_ITEMS), { origin: "https://evil.example" }),
      403,
      "forbidden",
      "bad_origin",
    ],
    ["no Origin", () => make_request(report(VALID_ITEMS), { origin: "" }), 403, "forbidden", "bad_origin"],
    [
      "a cross-site Sec-Fetch-Site",
      () => make_request(report(VALID_ITEMS), { "sec-fetch-site": "cross-site" }),
      403,
      "forbidden",
      "bad_origin",
    ],
    [
      "a declared Content-Length above 16 KiB",
      () => make_request(report(VALID_ITEMS), { "content-length": "16385" }),
      413,
      "too_large",
      "too_large",
    ],
    ["a 16,385-byte body", () => make_request(padded_body(16385)), 413, "too_large", "too_large"],
    ["a chunked body above 16 KiB", () => make_stream_request(16385), 413, "too_large", "too_large"],
    [
      "non-ASCII input",
      () => make_request(JSON.stringify(report(VALID_ITEMS)).replace("Comment", "Commént")),
      400,
      "bad_request",
      "non_ascii",
    ],
    [
      "escaped non-ASCII input",
      () => make_request(JSON.stringify(report(VALID_ITEMS)).replace("Comment", "Comm\\u00e9nt")),
      422,
      "invalid_report",
      "bad_schema",
    ],
    ["malformed JSON", () => make_request('{"v":1,'), 400, "bad_request", "bad_json"],
    ["an empty body", () => make_request(""), 400, "bad_request", "bad_json"],
    [
      "extra top-level properties",
      () => make_request({ ...report(VALID_ITEMS), note: "hello" }),
      422,
      "invalid_report",
      "bad_schema",
    ],
    [
      "extra item properties",
      () => make_request(report([{ ...VALID_ITEMS[1], names: ["NewKey"] } as unknown as Report_Item])),
      422,
      "invalid_report",
      "bad_schema",
    ],
    [
      "a forged path (index instead of [])",
      () =>
        make_request(report([{ ...VALID_ITEMS[2], path: ["Watch History", "VideoList", "0", "Date"] } as Report_Item])),
      422,
      "invalid_report",
      "bad_item",
    ],
    [
      "a raw record key",
      () =>
        make_request(
          report([
            {
              kind: "invalid_subsection",
              section: "Direct Message",
              path: ["Direct Messages", "ChatHistory", "Chat History with alice", "[]", "Content"],
              received: "number",
            },
          ]),
        ),
      422,
      "invalid_report",
      "bad_item",
    ],
    [
      "a __proto__ segment",
      () => make_request(report([{ kind: "unknown_key", section: "Your Activity", path: ["__proto__"], count: 1 }])),
      422,
      "invalid_report",
      "bad_schema",
    ],
    [
      "a constructor segment",
      () => make_request(report([{ kind: "unknown_key", section: "Your Activity", path: ["constructor"], count: 1 }])),
      422,
      "invalid_report",
      "bad_item",
    ],
    [
      "a __proto__ key in the JSON",
      () => make_request(JSON.stringify(report(VALID_ITEMS)).replace('{"v":1', '{"__proto__":{"admin":true},"v":1')),
      422,
      "invalid_report",
      "bad_schema",
    ],
    [
      "more than 5 missing_section items",
      () =>
        make_request(
          report(
            SECTION_NAMES.slice(0, 6).map((section) => ({ kind: "missing_section", section, received: "undefined" })),
          ),
        ),
      422,
      "invalid_report",
      "bad_envelope",
    ],
    [
      "more than 50 items",
      () =>
        make_request(
          report(
            Array.from(
              { length: 51 },
              (_, index): Report_Item => ({
                kind: "unknown_key",
                section: "Your Activity",
                path: ["Follower", `K${index}`],
                count: 1,
              }),
            ),
          ),
        ),
      422,
      "invalid_report",
      "bad_schema",
    ],
    [
      "duplicate count-only items",
      () => make_request(report([VALID_ITEMS[1], { ...VALID_ITEMS[1], count: 3 } as Report_Item])),
      422,
      "invalid_report",
      "bad_envelope",
    ],
    [
      "a found-elsewhere location the app does not know",
      () =>
        make_request(
          report([
            {
              kind: "found_elsewhere",
              section: "Your Activity",
              path: ["Like List"],
              found_in: "hello",
              fits: true,
            } as unknown as Report_Item,
          ]),
        ),
      422,
      "invalid_report",
      "bad_schema",
    ],
    [
      "a subsection found in its own section",
      () =>
        make_request(
          report([
            {
              kind: "found_elsewhere",
              section: "Your Activity",
              path: ["Like List"],
              found_in: "Your Activity",
              fits: true,
            },
          ]),
        ),
      422,
      "invalid_report",
      "bad_item",
    ],
    ["no items", () => make_request(report([])), 422, "invalid_report", "bad_schema"],
    ["a wrong version", () => make_request({ ...report(VALID_ITEMS), v: 2 }), 422, "invalid_report", "bad_schema"],
  ];

  for (const [name, build_request, status, error, code] of rejections) {
    test(`rejects ${name}`, async () => {
      const request = build_request();
      const response = await POST(request);
      const text = await response.text();

      assert.equal(response.status, status);
      assert.deepEqual(JSON.parse(text), { error });
      assert_safe_headers(response);
      assert.equal(logs.length, 1);
      const line = first_log_line();
      assert.equal(line, `schema_report {"mode":"dry_run","r":"${code}","n":0,"stale":0,"gh":null,"ghreq":null}`);
      for (const secret of ["alice", "NewKey", "hello", "admin", "evil", "Commént", "K49"]) {
        assert.ok(!text.includes(secret) && !line.includes(secret), secret);
      }
    });
  }

  test("checks Content-Type before Origin and Origin before the body", async () => {
    const response = await POST(
      make_request("not json", { "content-type": "text/plain", origin: "https://evil.example" }),
    );
    assert.equal(response.status, 415);
    const second = await POST(make_request("not json", { origin: "https://evil.example" }));
    assert.equal(second.status, 403);
  });
});

describe("POST /api/schema-report modes", () => {
  test("production without configuration answers 503, never a fake success", async () => {
    process.env.VERCEL_ENV = "production";
    const response = await POST(make_request(report(VALID_ITEMS), { origin: "https://ttwrapped.com" }));
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "unavailable" });
    assert.match(first_log_line(), /"mode":"off","r":"mode_off"/);
  });

  test("a preview deployment also allows its own origin", async () => {
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL = "ttwrapped-git-branch.vercel.app";
    const preview = await POST(
      make_request(report(VALID_ITEMS), { origin: "https://ttwrapped-git-branch.vercel.app" }),
    );
    assert.equal(preview.status, 200);
    assert.equal((await preview.json()).result, "dry_run");
  });

  test("the sandbox interlock keeps the production repo in dry-run outside production", async () => {
    process.env.SCHEMA_REPORT_LIVE = "1";
    process.env.SCHEMA_REPORT_GH_REPO = "EKO-GITHUB/ttwrapped";
    process.env.SCHEMA_REPORT_GH_TOKEN = "github_pat_0123456789abcdefghij";
    process.env.SCHEMA_REPORT_GH_BOT_LOGIN = "someone";
    const response = await POST(make_request(report(VALID_ITEMS)));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).result, "dry_run");
  });
});

function first_log_line(): string {
  const [first] = logs;
  assert.ok(first, "the route logged a line");
  return first.line;
}

function report(items: Report_Item[]): Report_Request {
  return { v: 1, schema_fp: schema_fingerprint(), truncated: false, items };
}

function make_request(body: unknown, headers: Record<string, string> = {}): Request {
  const merged: Record<string, string> = { "content-type": "application/json", origin: ORIGIN, ...headers };
  for (const [key, value] of Object.entries(merged)) if (value === "") delete merged[key];
  return new Request("http://localhost:3000/api/schema-report", {
    method: "POST",
    headers: merged,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function make_stream_request(byte_count: number): Request {
  const chunk = new TextEncoder().encode(" ".repeat(1024));
  let sent = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent >= byte_count) return controller.close();
      const next = chunk.slice(0, Math.min(chunk.length, byte_count - sent));
      sent += next.length;
      controller.enqueue(next);
    },
  });
  return new Request("http://localhost:3000/api/schema-report", {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN },
    body: stream,
    duplex: "half",
  } as RequestInit);
}

function padded_body(byte_count: number): string {
  const json = JSON.stringify(report(VALID_ITEMS));
  return json + " ".repeat(byte_count - json.length);
}

function assert_safe_headers(response: Response) {
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.match(response.headers.get("content-type") ?? "", /^application\/json/);
  assert.equal(response.headers.get("access-control-allow-origin"), null);
}

function set_env(key: string, value: string | undefined) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}
