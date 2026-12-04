import { createHash, generateKeyPairSync } from "node:crypto";
import type { Github_Config } from "@/lib/schema_report/server/report_config";

export type Fake_Issue = {
  number: number;
  title: string;
  body: string;
  state: "open" | "closed";
  state_reason: string | null;
  user: { login: string };
  labels: { name: string }[];
  author_association: string;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
};

export type Fake_Call = {
  method: string;
  path: string;
  body: unknown;
  headers: Record<string, string>;
  init: RequestInit;
  at_ms: number;
};

type Interceptor = (call: Fake_Call) => Response | null;

export type Fake_Clock = { now_ms: number; now: () => number; sleep: (ms: number) => Promise<void> };

export const REPO = "sandbox-owner/sandbox-repo";
export const BOT_LOGIN = "ttwrapped-dev[bot]";
export const OWNER_LOGIN = "sandbox-owner";
export const INSTALLATION_ID = "4242";
export const REPO_ID = 777;

/** A small in-memory stand-in for the GitHub REST endpoints the reporter uses. Never touches the network. */
export function create_fake_github(clock: Fake_Clock) {
  const issues: Fake_Issue[] = [];
  const calls: Fake_Call[] = [];
  const interceptors: Interceptor[] = [];
  const settings = { drop_labels_on_create: false, ignore_label_endpoint: false, next_page: false };
  let before_create: (() => void) | null = null;
  let token_counter = 0;

  function add_issue(partial: Partial<Fake_Issue> & { body: string }): Fake_Issue {
    const now = new Date(clock.now_ms).toISOString();
    const issue: Fake_Issue = {
      number: issues.length + 1,
      title: "Schema drift: seeded",
      state: "open",
      state_reason: null,
      user: { login: BOT_LOGIN },
      labels: [{ name: "schema-drift" }],
      author_association: "NONE",
      created_at: now,
      updated_at: now,
      closed_at: null,
      ...partial,
    };
    issues.push(issue);
    return issue;
  }

  async function fake_fetch(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
    const url = new URL(String(input));
    const headers = Object.fromEntries(new Headers(init.headers).entries());
    const call: Fake_Call = {
      method: init.method ?? "GET",
      path: url.pathname + url.search,
      body: typeof init.body === "string" ? JSON.parse(init.body) : null,
      headers,
      init,
      at_ms: clock.now_ms,
    };
    calls.push(call);

    if (url.origin !== "https://api.github.com") throw new Error(`unexpected host ${url.origin}`);
    for (const interceptor of interceptors) {
      const response = interceptor(call);
      if (response) return response;
    }
    return route(call, url);
  }

  function route(call: Fake_Call, url: URL): Response {
    const repo_prefix = `/repos/${REPO}/issues`;

    if (call.method === "POST" && url.pathname === `/app/installations/${INSTALLATION_ID}/access_tokens`) {
      token_counter += 1;
      // GitHub's installation tokens are about 390 characters long since 2026.
      const token = `ghs_fake${String(token_counter).padStart(382, "0")}`;
      return json(201, { token, expires_at: new Date(clock.now_ms + 60 * 60 * 1000).toISOString() });
    }

    if (call.method === "GET" && url.pathname === repo_prefix) {
      const labels = url.searchParams.get("labels");
      if (labels) {
        const listed = issues
          .filter((issue) => issue.labels.some((label) => label.name === labels))
          .sort((a, b) => a.number - b.number);
        const etag = `"${createHash("sha1").update(JSON.stringify(listed)).digest("hex")}"`;
        if (call.headers["if-none-match"] === etag) return new Response(null, { status: 304, headers: { etag } });
        const link = settings.next_page ? `<https://api.github.com${repo_prefix}?page=2>; rel="next"` : "";
        return json(200, listed, link ? { etag, link } : { etag });
      }
      const per_page = Number(url.searchParams.get("per_page") ?? 30);
      return json(200, [...issues].sort((a, b) => b.number - a.number).slice(0, per_page));
    }

    if (call.method === "POST" && url.pathname === repo_prefix) {
      before_create?.();
      const body = call.body as { title: string; body: string; labels: string[] };
      const issue = add_issue({
        title: body.title,
        body: body.body,
        labels: settings.drop_labels_on_create ? [] : body.labels.map((name) => ({ name })),
      });
      return json(201, issue);
    }

    const label_match = url.pathname.match(new RegExp(`^${repo_prefix}/(\\d+)/labels$`));
    if (call.method === "POST" && label_match) {
      const issue = issues.find((candidate) => candidate.number === Number(label_match[1]));
      if (!issue) return json(404, { message: "Not Found" });
      if (!settings.ignore_label_endpoint) {
        for (const name of (call.body as { labels: string[] }).labels) {
          if (!issue.labels.some((label) => label.name === name)) issue.labels.push({ name });
        }
      }
      return json(200, issue.labels);
    }

    const issue_match = url.pathname.match(new RegExp(`^${repo_prefix}/(\\d+)$`));
    if (call.method === "PATCH" && issue_match) {
      const issue = issues.find((candidate) => candidate.number === Number(issue_match[1]));
      if (!issue) return json(404, { message: "Not Found" });
      const patch = call.body as { body?: string; state?: "open" | "closed"; state_reason?: string };
      const now = new Date(clock.now_ms).toISOString();
      if (patch.body !== undefined) issue.body = patch.body;
      if (patch.state) {
        issue.state = patch.state;
        issue.state_reason = patch.state_reason ?? null;
        issue.closed_at = patch.state === "closed" ? now : null;
      }
      issue.updated_at = now;
      return json(200, issue);
    }

    return json(404, { message: "Not Found" });
  }

  return {
    issues,
    calls,
    settings,
    fetch: fake_fetch as typeof fetch,
    add_issue,
    intercept: (interceptor: Interceptor) => interceptors.push(interceptor),
    on_before_create: (callback: () => void) => {
      before_create = callback;
    },
    writes: () => calls.filter((call) => call.method !== "GET" && !call.path.startsWith("/app/")),
  };
}

export function create_clock(start_iso = "2026-12-03T12:00:00.000Z"): Fake_Clock {
  const clock: Fake_Clock = {
    now_ms: Date.parse(start_iso),
    now: () => clock.now_ms,
    sleep: async (ms) => {
      clock.now_ms += ms;
    },
  };
  return clock;
}

let cached_key: { private_pem: string; public_pem: string } | null = null;

export function get_test_key(): { private_pem: string; public_pem: string } {
  if (!cached_key) {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    cached_key = {
      private_pem: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
      public_pem: publicKey.export({ type: "spki", format: "pem" }).toString(),
    };
  }
  return cached_key;
}

export function create_test_config(overrides: Partial<Github_Config> = {}): Github_Config {
  return {
    auth: {
      kind: "app",
      client_id: "Iv1.testclient",
      private_key_pem: get_test_key().private_pem,
      installation_id: INSTALLATION_ID,
      repo_id: REPO_ID,
    },
    repo: REPO,
    bot_login: BOT_LOGIN,
    build: "abc1234",
    build_time_ms: Date.parse("2026-12-01T00:00:00.000Z"),
    ...overrides,
  };
}

export function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "x-github-request-id": "ABCD:1234:5678", ...headers },
  });
}
