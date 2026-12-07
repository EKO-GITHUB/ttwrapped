import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import { POST } from "@/app/api/schema-report/route";
import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import { build_report } from "@/lib/schema_report/build_report";
import type { Report_Request } from "@/lib/schema_report/report_wire_schema";
import { schema_fingerprint } from "@/lib/schema_report/schema_walker";
import {
  REPORT_ENDPOINT,
  type Report_Outcome,
  can_retry_report,
  get_outcome_message,
  is_report_answered,
  read_report_response,
  send_report,
} from "@/lib/schema_report/send_report";
import { is_plain_object } from "@/stores/json_types";
import type { Schema_Issue } from "@/stores/schema_drift";
import { useData_store } from "@/stores/useData_store";
import { validate_sections } from "@/stores/validate_sections";

type Fetch_Call = { url: string; init: RequestInit };

const REPORT: Report_Request = {
  v: 1,
  schema_fp: schema_fingerprint(),
  truncated: false,
  items: [
    {
      kind: "invalid_subsection",
      section: "Your Activity",
      path: ["Watch History", "VideoList", "[]", "Date"],
      received: "number",
    },
  ],
};

const ISSUE: Schema_Issue = {
  section: "Your Activity",
  kind: "invalid_subsection",
  path: ["Watch History", "VideoList", "[]", "Date"],
  expected: ["string"],
  received: "number",
  loss: "all",
};

const original_fetch = globalThis.fetch;
let calls: Fetch_Call[] = [];

beforeEach(() => {
  calls = [];
  useData_store.getState().reset();
});

afterEach(() => {
  globalThis.fetch = original_fetch;
});

describe("send_report", () => {
  test("POSTs exactly the previewed object once, without credentials, cache or logging", async () => {
    stub_fetch(() => json_response(200, { result: "already_fixed" }));
    const logged = capture_console();
    try {
      assert.deepEqual(await send_report(REPORT, false), { kind: "already_fixed" });
    } finally {
      logged.restore();
    }

    assert.equal(calls.length, 1);
    const [call] = calls;
    assert.ok(call);
    const { url, init } = call;
    assert.equal(url, REPORT_ENDPOINT);
    assert.equal(init.method, "POST");
    assert.deepEqual(init.headers, { "Content-Type": "application/json" });
    assert.equal(init.body, JSON.stringify(REPORT));
    assert.equal(init.credentials, "omit");
    assert.equal(init.cache, "no-store");
    assert.ok(init.signal instanceof AbortSignal);
    assert.deepEqual(logged.lines, []);
  });

  test("a network error offers one retry, a second one does not", async () => {
    stub_fetch(() => Promise.reject(new TypeError("Failed to fetch")));
    assert.deepEqual(await send_report(REPORT, false), { kind: "network_error", can_retry: true });
    assert.deepEqual(await send_report(REPORT, true), { kind: "network_error", can_retry: false });
    assert.equal(calls.length, 2);
  });

  test("a body that fails to arrive counts as a network error", async () => {
    stub_fetch(() => {
      const body = new ReadableStream({ start: (controller) => controller.error(new Error("reset")) });
      return Promise.resolve(new Response(body, { status: 200 }));
    });
    assert.deepEqual(await send_report(REPORT, false), { kind: "network_error", can_retry: true });
  });
});

describe("read_report_response", () => {
  test("maps every documented answer, including non-JSON WAF pages", () => {
    const cases: [number, string, Report_Outcome][] = [
      [200, JSON.stringify({ result: "already_fixed" }), { kind: "already_fixed" }],
      [
        200,
        JSON.stringify({ result: "dry_run", would: [{ section: "comment", action: "create", title: "T", body: "B" }] }),
        {
          kind: "dry_run",
          would: [{ section: "comment", sections: ["comment"], action: "create", title: "T", body: "B" }],
        },
      ],
      [
        200,
        JSON.stringify({
          result: "dry_run",
          would: [{ section: "comment", sections: ["comment", "post"], action: "create", title: "T", body: "B" }],
        }),
        {
          kind: "dry_run",
          would: [{ section: "comment", sections: ["comment", "post"], action: "create", title: "T", body: "B" }],
        },
      ],
      [
        200,
        JSON.stringify({
          result: "filed",
          issues: [{ section: "comment", sections: ["comment", "post"], url: "https://github.com/o/r/issues/1" }],
          unfiled: 3,
        }),
        {
          kind: "filed",
          issues: [{ section: "comment", sections: ["comment", "post"], url: "https://github.com/o/r/issues/1" }],
          unfiled: 3,
        },
      ],
      [200, JSON.stringify({ result: "filed", issues: [], unfiled: -1 }), { kind: "unavailable" }],
      [200, "<html>proxy</html>", { kind: "unavailable" }],
      [200, JSON.stringify({ result: "something_new" }), { kind: "unavailable" }],
      [429, JSON.stringify({ error: "busy", retry_after: 60 }), { kind: "busy" }],
      [429, "Too Many Requests", { kind: "busy" }],
      [503, JSON.stringify({ error: "unavailable" }), { kind: "unavailable" }],
      [503, "", { kind: "unavailable" }],
      [403, "<html>Forbidden by the firewall</html>", { kind: "unavailable" }],
      [403, JSON.stringify({ error: "forbidden" }), { kind: "rejected" }],
      [400, JSON.stringify({ error: "bad_request" }), { kind: "rejected" }],
      [413, JSON.stringify({ error: "too_large" }), { kind: "rejected" }],
      [415, JSON.stringify({ error: "unsupported_media_type" }), { kind: "rejected" }],
      [422, JSON.stringify({ error: "invalid_report" }), { kind: "rejected" }],
      [404, "Not Found", { kind: "rejected" }],
      [500, "Internal Server Error", { kind: "unavailable" }],
      [502, "Bad Gateway", { kind: "unavailable" }],
    ];
    for (const [status, text, expected] of cases) {
      assert.deepEqual(read_report_response(status, text), expected, `${status} ${text}`);
    }
  });

  test("keeps only https://github.com issue links", () => {
    const issues = [
      { section: "your-activity", url: "https://github.com/EKO-GITHUB/ttwrapped/issues/3" },
      { section: "comment", url: "javascript:alert(1)" },
      { section: "post", url: "http://github.com/EKO-GITHUB/ttwrapped/issues/4" },
      { section: "profile", url: "https://github.com.evil.example/x" },
      { section: "export-layout", url: "not a url" },
    ];
    for (const result of ["filed", "already_known"] as const) {
      assert.deepEqual(read_report_response(200, JSON.stringify({ result, issues })), {
        kind: result,
        issues: [{ ...issues[0], sections: ["your-activity"] }],
        unfiled: 0,
      });
    }
  });

  test("uses the spec's wording for every outcome", () => {
    const messages: [Report_Outcome, string][] = [
      [{ kind: "filed", issues: [], unfiled: 0 }, "Thanks, your report was sent."],
      [{ kind: "already_known", issues: [], unfiled: 0 }, "Thanks, your report was sent."],
      [
        { kind: "already_fixed" },
        "This has already been fixed in a newer version of TTWrapped. Reload the page and upload your file again.",
      ],
      [{ kind: "dry_run", would: [] }, "Test mode: nothing was sent."],
      [{ kind: "busy" }, "Too many reports right now. Please try again later."],
      [{ kind: "unavailable" }, "Reporting is temporarily unavailable. Please try again later."],
      [{ kind: "rejected" }, "This report couldn't be sent."],
      [{ kind: "network_error", can_retry: true }, "Couldn't reach the server (an ad blocker may be blocking it)."],
    ];
    for (const [outcome, message] of messages) assert.equal(get_outcome_message(outcome), message);
    assert.equal(
      get_outcome_message({ kind: "filed", issues: [], unfiled: 3 }),
      "Thanks, your report was sent, but 3 of its lines couldn't be filed right now. They'll be filed when someone reports them again.",
    );
    assert.equal(
      get_outcome_message({ kind: "filed", issues: [], unfiled: 1 }),
      "Thanks, your report was sent, but 1 of its lines couldn't be filed right now. It'll be filed when someone reports it again.",
    );

    assert.deepEqual(
      messages.map(([outcome]) => is_report_answered(outcome)),
      [true, true, true, true, false, false, false, false],
    );
    assert.equal(can_retry_report({ kind: "network_error", can_retry: true }), true);
    assert.equal(can_retry_report({ kind: "network_error", can_retry: false }), false);
    assert.equal(can_retry_report({ kind: "unavailable" }), false);
    assert.equal(can_retry_report(null), false);
  });
});

describe("client to route round trip (dry run)", () => {
  test("the report built from a drifted export is accepted and answered with one would-be issue holding every line", async () => {
    const saved_env = { VERCEL_ENV: process.env.VERCEL_ENV, SCHEMA_REPORT_LIVE: process.env.SCHEMA_REPORT_LIVE };
    delete process.env.VERCEL_ENV;
    delete process.env.SCHEMA_REPORT_LIVE;
    const original_info = console.info;
    console.info = () => undefined;

    stub_fetch((url, init) => {
      const headers = new Headers(init.headers);
      headers.set("Origin", "http://localhost:3000");
      headers.set("Sec-Fetch-Site", "same-origin");
      return POST(new Request(new URL(url, "http://localhost:3000"), { ...init, headers }));
    });

    try {
      const report = build_report(validate_sections(create_drifted_export()).schema_issues);
      assert.ok(report.items.length > 0);

      const outcome = await send_report(report, false);
      assert.equal(outcome.kind, "dry_run");
      assert.ok(outcome.kind === "dry_run" && outcome.would.length === 1);
      const [would] = outcome.would;
      assert.ok(would);
      assert.equal(would.title, "Schema drift: Your Activity (new fields in 1 other section)");
      assert.ok(would.body.includes("Top level > New Top Level Section: new section, {}"));
      assert.ok(would.body.includes("Your Activity > Fundraiser: expected object, got missing"));
      assert.ok(would.body.includes("Your Activity > Follower > NewFollower?: new field, string"));
      assert.ok(!would.body.includes("Zorble"));
    } finally {
      console.info = original_info;
      for (const [key, value] of Object.entries(saved_env)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
});

describe("store send_schema_report", () => {
  test("switches to sending synchronously and sends only once per upload", async () => {
    load_drifted_upload();
    stub_fetch(() => json_response(200, { result: "filed", issues: [] }));

    const pending = useData_store.getState().send_schema_report(REPORT);
    assert.equal(useData_store.getState().schema_report_status, "sending");
    await useData_store.getState().send_schema_report(REPORT);
    await pending;

    assert.equal(useData_store.getState().schema_report_status, "sent");
    assert.deepEqual(useData_store.getState().schema_report_result, { kind: "filed", issues: [], unfiled: 0 });
    await useData_store.getState().send_schema_report(REPORT);
    assert.equal(calls.length, 1);
  });

  test("allows one user-initiated retry after a network error and none after other failures", async () => {
    load_drifted_upload();
    stub_fetch(() => Promise.reject(new TypeError("Failed to fetch")));

    await useData_store.getState().send_schema_report(REPORT);
    assert.equal(useData_store.getState().schema_report_status, "failed");
    assert.deepEqual(useData_store.getState().schema_report_result, { kind: "network_error", can_retry: true });

    await useData_store.getState().send_schema_report(REPORT);
    assert.deepEqual(useData_store.getState().schema_report_result, { kind: "network_error", can_retry: false });

    await useData_store.getState().send_schema_report(REPORT);
    assert.equal(calls.length, 2);

    load_drifted_upload();
    stub_fetch(() => json_response(503, { error: "unavailable" }));
    await useData_store.getState().send_schema_report(REPORT);
    await useData_store.getState().send_schema_report(REPORT);
    assert.equal(useData_store.getState().schema_report_status, "failed");
    assert.deepEqual(useData_store.getState().schema_report_result, { kind: "unavailable" });
    assert.equal(calls.length, 3);
  });

  test("never sends in demo mode or with an empty report", async () => {
    stub_fetch(() => json_response(200, { result: "already_fixed" }));
    useData_store.setState({ schema_issues: [ISSUE], is_demo_mode: true });
    await useData_store.getState().send_schema_report(REPORT);

    load_drifted_upload();
    await useData_store.getState().send_schema_report({ ...REPORT, items: [] });

    assert.equal(calls.length, 0);
    assert.equal(useData_store.getState().schema_report_status, "idle");
  });

  test("drops the answer when the upload was replaced while sending", async () => {
    load_drifted_upload();
    let respond: (response: Response) => void = () => undefined;
    stub_fetch(() => new Promise<Response>((resolve) => (respond = resolve)));

    const pending = useData_store.getState().send_schema_report(REPORT);
    useData_store.getState().reset();
    respond(new Response(JSON.stringify({ result: "filed", issues: [] }), { status: 200 }));
    await pending;

    assert.equal(useData_store.getState().schema_report_status, "idle");
    assert.equal(useData_store.getState().schema_report_result, null);
  });

  test("a new upload or the demo resets the report status", async () => {
    load_drifted_upload();
    stub_fetch(() => json_response(200, { result: "already_fixed" }));
    await useData_store.getState().send_schema_report(REPORT);
    assert.equal(useData_store.getState().schema_report_status, "sent");

    await useData_store.getState().load_demo_data();
    assert.equal(useData_store.getState().schema_report_status, "idle");
    assert.equal(useData_store.getState().schema_report_result, null);
    assert.deepEqual(useData_store.getState().schema_issues, []);

    load_drifted_upload();
    await useData_store.getState().send_schema_report(REPORT);
    assert.equal(useData_store.getState().schema_report_status, "sent");

    const scope = globalThis as { FileReader?: unknown };
    const original_file_reader = scope.FileReader;
    scope.FileReader = Text_File_Reader;
    try {
      const file = new File([JSON.stringify(create_drifted_export())], "export.json", { type: "application/json" });
      await useData_store.getState().handle_file_load([{ file, path: file.name }]);
    } finally {
      scope.FileReader = original_file_reader;
    }
    assert.equal(useData_store.getState().error, null);
    assert.equal(useData_store.getState().schema_report_status, "idle");
    assert.equal(useData_store.getState().schema_report_result, null);
    assert.ok(useData_store.getState().schema_issues.length > 0);
  });
});

class Text_File_Reader {
  onload: ((event: { target: { result: string } }) => void) | null = null;
  onerror: (() => void) | null = null;

  readAsText(file: Blob) {
    file.text().then(
      (result) => this.onload?.({ target: { result } }),
      () => this.onerror?.(),
    );
  }
}

function load_drifted_upload() {
  useData_store.setState({
    schema_issues: [{ ...ISSUE }],
    is_demo_mode: false,
    schema_report_status: "idle",
    schema_report_result: null,
  });
}

function stub_fetch(handler: (url: string, init: RequestInit) => Promise<Response>) {
  globalThis.fetch = (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push({ url, init });
    return handler(url, init);
  };
}

function json_response(status: number, body: unknown): Promise<Response> {
  return Promise.resolve(new Response(JSON.stringify(body), { status }));
}

function capture_console() {
  const methods = ["log", "info", "warn", "error", "debug"] as const;
  const originals = methods.map((method) => ({ method, original: console[method] }));
  const lines: string[] = [];
  for (const method of methods) console[method] = (...args: unknown[]) => lines.push(args.map(String).join(" "));
  return {
    lines,
    restore: () => originals.forEach(({ method, original }) => (console[method] = original)),
  };
}

function create_drifted_export() {
  const data: Record<string, unknown> = generate_demo_data();
  const activity = get_object_at(data, "Your Activity");
  delete activity.Fundraiser;
  get_object_at(activity, "Watch History", "VideoList", 0).Date = 1733000000;
  get_object_at(activity, "Follower").NewFollowerZorble = "x";
  data["New Top Level Section"] = {};
  return data;
}

function get_object_at(root: unknown, ...path: (string | number)[]): Record<string, unknown> {
  const value = path.reduce<unknown>(
    (current, key) => (typeof current === "object" && current !== null ? Reflect.get(current, key) : undefined),
    root,
  );
  assert.ok(is_plain_object(value), `the demo export has an object at ${path.join(" > ")}`);
  return value;
}
