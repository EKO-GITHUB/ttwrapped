import "server-only";
import { z } from "zod";
import {
  type Cached_Token,
  build_token_request,
  create_app_jwt,
  is_token_fresh,
  parse_token_response,
} from "./github_auth";
import { parse_issue_slugs } from "./issue_document";
import type { Github_Config } from "./report_config";

export const TRACKED_LABEL = "schema-drift";
export const PAUSE_LABEL = "schema-drift-paused";

export type Github_Issue = {
  number: number;
  state: "open" | "closed";
  state_reason: string | null;
  body: string;
  author: string;
  labels: string[];
  author_association: string;
  created_at_ms: number;
  updated_at_ms: number;
  closed_at_ms: number | null;
};

/** An issue filed by the bot, with the section slugs it covers. */
export type Tracked_Issue = Github_Issue & { slugs: string[] };

export type Tracked_Listing = { tracked: Tracked_Issue[]; kill_switch: boolean };

type Tracked_Cache = { etag: string | null; fetched_at_ms: number; issues: Github_Issue[] };

/**
 * Per-instance state, shared by concurrent invocations of a warm function instance. `lock` serialises whole
 * requests (see run_exclusive); `recent_creates_ms` and `issue_writes_ms` remember this instance's own writes so
 * the create cap and the per-issue cooldown hold even if a later listing lags behind them.
 */
export type Github_State = {
  paused_until_ms: number;
  creates_paused_until_ms: number;
  token: Cached_Token | null;
  tracked: Tracked_Cache | null;
  last_write_at_ms: number;
  lock: Promise<void>;
  recent_creates_ms: number[];
  issue_writes_ms: Map<number, number>;
};

export type Github_Deps = {
  fetch: typeof fetch;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
};

export type Github_Context = {
  config: Github_Config;
  state: Github_State;
  deps: Github_Deps;
  started_at_ms: number;
  trace: { status: number | null; request_id: string | null; stage: string | null; warning: string | null };
};

/** Closing is only ever as a duplicate, and a closed issue is never reopened. */
export type Issue_Patch = { body?: string; state?: "closed"; state_reason?: "duplicate" };

type Api_Request = {
  method: "GET" | "POST" | "PATCH";
  path: string;
  body?: string;
  expect: 200 | 201;
  etag?: string | null;
  stage: string;
  is_issue_create?: boolean;
  issue_number?: number;
};

type Api_Response = { status: number; json: unknown; etag: string | null; has_next_page: boolean };

/** A fixed failure code; the route answers 503 (or 429) and logs only the code. */
export class Report_Failure extends Error {
  readonly code: string;
  readonly http_status: 429 | 503;
  readonly retry_after_s: number | null;

  constructor(code: string, http_status: 429 | 503 = 503, retry_after_s: number | null = null) {
    super(code);
    this.name = "Report_Failure";
    this.code = code;
    this.http_status = http_status;
    this.retry_after_s = retry_after_s;
  }
}

const GITHUB_API = "https://api.github.com";
const API_VERSION = "2026-03-10";
const USER_AGENT = "ttwrapped-schema-report";
const REQUEST_TIMEOUT_MS = 8000;
const LAST_CALL_START_MS = 10000;
const WRITE_GAP_MS = 1000;
const TRACKED_TTL_MS = 30 * 1000;
const GENERIC_PAUSE_MS = 10 * 60 * 1000;
const MIN_RATE_LIMIT_PAUSE_S = 60;
const MAX_PAUSE_MS = 24 * 60 * 60 * 1000;
const CREATE_PAUSE_MS = 60 * 60 * 1000;
const GUARD_PAGE_SIZE = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const Date_Text_Schema = z.string().refine((value) => Number.isFinite(Date.parse(value)));

const Github_Issue_Schema = z.object({
  number: z.number().int().positive(),
  state: z.enum(["open", "closed"]),
  state_reason: z.string().nullish(),
  body: z.string().nullish(),
  user: z.object({ login: z.string() }).nullish(),
  labels: z.array(z.union([z.string(), z.object({ name: z.string() })])).optional(),
  author_association: z.string().optional(),
  created_at: Date_Text_Schema,
  updated_at: Date_Text_Schema,
  closed_at: Date_Text_Schema.nullish(),
});

const Label_List_Schema = z.array(z.object({ name: z.string() }));

export const shared_github_state = create_github_state();

export function create_github_state(): Github_State {
  return {
    paused_until_ms: 0,
    creates_paused_until_ms: 0,
    token: null,
    tracked: null,
    last_write_at_ms: 0,
    lock: Promise.resolve(),
    recent_creates_ms: [],
    issue_writes_ms: new Map(),
  };
}

/**
 * Runs one request's GitHub work while no other request on this instance runs its own, so every limit check
 * (create guard, open cap, create pause, per-issue cooldown) sees the writes of the requests before it. Waits at
 * most until the request's last-call deadline, then fails with gh_deadline. Separate instances can still race;
 * the label-independent guard and duplicate reconciliation bound that case.
 */
export async function run_exclusive<T>(ctx: Github_Context, task: () => Promise<T>): Promise<T> {
  const previous = ctx.state.lock;
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  ctx.state.lock = previous.then(() => held);

  try {
    await wait_for_turn(ctx, previous);
    return await task();
  } finally {
    release();
  }
}

export function create_github_context(
  config: Github_Config,
  options: { state?: Github_State; deps?: Partial<Github_Deps> } = {},
): Github_Context {
  const deps: Github_Deps = {
    fetch: options.deps?.fetch ?? ((input, init) => fetch(input, init)),
    now: options.deps?.now ?? Date.now,
    sleep: options.deps?.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms))),
  };
  return {
    config,
    state: options.state ?? shared_github_state,
    deps,
    started_at_ms: deps.now(),
    trace: { status: null, request_id: null, stage: null, warning: null },
  };
}

/**
 * Issues labelled schema-drift, filtered to those authored by the bot whose body starts with our marker.
 * Cached for 30 s per instance and revalidated with If-None-Match. `fresh` skips both (used to reconcile).
 * The owner kill switch is an open issue labelled schema-drift + schema-drift-paused, authored by the owner.
 */
export async function list_tracked_issues(ctx: Github_Context, fresh = false): Promise<Tracked_Listing> {
  const cache = ctx.state.tracked;
  if (!fresh && cache && ctx.deps.now() - cache.fetched_at_ms < TRACKED_TTL_MS)
    return derive_listing(ctx, cache.issues);

  const response = await api_request(ctx, {
    method: "GET",
    path: `/repos/${ctx.config.repo}/issues?labels=${TRACKED_LABEL}&state=all&sort=created&direction=asc&per_page=100`,
    expect: 200,
    etag: fresh ? null : (cache?.etag ?? null),
    stage: fresh ? "relist" : "list",
  });

  if (response.status === 304 && cache) {
    cache.fetched_at_ms = ctx.deps.now();
    return derive_listing(ctx, cache.issues);
  }
  if (response.has_next_page) throw new Report_Failure("gh_too_many_tracked");

  const issues = parse_issue_list(response.json);
  ctx.state.tracked = { etag: response.etag, fetched_at_ms: ctx.deps.now(), issues };
  return derive_listing(ctx, issues);
}

/** The tracked listing as last seen by this instance, including this request's own writes. No network. */
export function get_cached_listing(ctx: Github_Context): Tracked_Listing {
  return derive_listing(ctx, ctx.state.tracked?.issues ?? []);
}

/**
 * Label-independent create guard: counts issues the bot created in the last 24 h among the 30 newest issues, and
 * never less than the creates this instance itself sent in that window.
 * `is_uncertain` is set when all 30 are that recent, so older bot issues might be hidden on the next page.
 */
export async function get_recent_bot_creates(ctx: Github_Context): Promise<{ count: number; is_uncertain: boolean }> {
  const response = await api_request(ctx, {
    method: "GET",
    path: `/repos/${ctx.config.repo}/issues?state=all&sort=created&direction=desc&per_page=${GUARD_PAGE_SIZE}`,
    expect: 200,
    stage: "guard",
  });
  const issues = parse_issue_list(response.json);
  const since_ms = ctx.deps.now() - DAY_MS;
  const bot = ctx.config.bot_login.toLowerCase();
  const listed_count = issues.filter((issue) => issue.author === bot && issue.created_at_ms >= since_ms).length;
  const own_count = ctx.state.recent_creates_ms.filter((sent_ms) => sent_ms >= since_ms).length;
  const oldest = issues[issues.length - 1];
  const is_uncertain = issues.length >= GUARD_PAGE_SIZE && oldest !== undefined && oldest.created_at_ms >= since_ms;
  return { count: Math.max(listed_count, own_count), is_uncertain };
}

/** The latest write to an issue: GitHub's updated_at, or this instance's own last PATCH if that is newer. */
export function get_last_write_ms(ctx: Github_Context, issue: Github_Issue): number {
  return Math.max(issue.updated_at_ms, ctx.state.issue_writes_ms.get(issue.number) ?? 0);
}

export async function create_issue(ctx: Github_Context, title: string, body: string): Promise<Github_Issue> {
  const response = await api_request(ctx, {
    method: "POST",
    path: `/repos/${ctx.config.repo}/issues`,
    body: JSON.stringify({ title, body, labels: [TRACKED_LABEL] }),
    expect: 201,
    stage: "create",
    is_issue_create: true,
  });
  const issue = parse_issue(response.json);
  upsert_cached_issue(ctx, issue);
  return issue;
}

export async function add_tracked_label(ctx: Github_Context, issue: Github_Issue): Promise<Github_Issue> {
  const response = await api_request(ctx, {
    method: "POST",
    path: `/repos/${ctx.config.repo}/issues/${issue.number}/labels`,
    body: JSON.stringify({ labels: [TRACKED_LABEL] }),
    expect: 200,
    stage: "label",
  });
  const parsed = Label_List_Schema.safeParse(response.json);
  if (!parsed.success) throw new Report_Failure("gh_bad_response");
  const updated = { ...issue, labels: parsed.data.map((label) => label.name.toLowerCase()) };
  upsert_cached_issue(ctx, updated);
  return updated;
}

export async function update_issue(ctx: Github_Context, number: number, patch: Issue_Patch): Promise<Github_Issue> {
  const response = await api_request(ctx, {
    method: "PATCH",
    path: `/repos/${ctx.config.repo}/issues/${number}`,
    body: JSON.stringify(patch),
    expect: 200,
    stage: patch.state_reason === "duplicate" ? "close" : "patch",
    issue_number: number,
  });
  const issue = parse_issue(response.json);
  upsert_cached_issue(ctx, issue);
  return issue;
}

export function issue_url(ctx: Github_Context, number: number): string {
  return `https://github.com/${ctx.config.repo}/issues/${number}`;
}

async function api_request(ctx: Github_Context, request: Api_Request, attempt = 0): Promise<Api_Response> {
  assert_can_call(ctx);
  ctx.trace.stage = request.stage;

  const authorization = `Bearer ${await get_access_token(ctx)}`;
  const response =
    request.method === "GET"
      ? await send_request(ctx, request, authorization)
      : await run_spaced_write(ctx, request, () => send_request(ctx, request, authorization));

  if (response.status === 401 && ctx.config.auth.kind === "app") {
    ctx.state.token = null;
    if (request.method === "GET" && attempt === 0) {
      await discard_body(response);
      return api_request(ctx, request, attempt + 1);
    }
  }
  return read_response(ctx, request, response);
}

async function get_access_token(ctx: Github_Context): Promise<string> {
  const { auth } = ctx.config;
  if (auth.kind === "token") return auth.token;
  if (is_token_fresh(ctx.state.token, ctx.deps.now())) return ctx.state.token.value;

  const jwt = create_app_jwt(auth.client_id, auth.private_key_pem, ctx.deps.now());
  const token_request = build_token_request(auth);
  const request: Api_Request = { method: "POST", ...token_request, expect: 201, stage: "token" };
  const stage = ctx.trace.stage;
  ctx.trace.stage = "token";

  const response = await read_response(ctx, request, await send_request(ctx, request, `Bearer ${jwt}`));
  const token = parse_token_response(response.json);
  if (!token) throw new Report_Failure("gh_bad_response");

  ctx.trace.stage = stage;
  if (token.refresh_at_ms > ctx.deps.now()) ctx.state.token = token;
  return token.value;
}

async function send_request(ctx: Github_Context, request: Api_Request, authorization: string): Promise<Response> {
  let response: Response;
  try {
    response = await ctx.deps.fetch(`${GITHUB_API}${request.path}`, {
      method: request.method,
      headers: build_headers(authorization, request),
      body: request.body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const is_timeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    throw new Report_Failure(is_timeout ? "gh_timeout" : "gh_network");
  }
  ctx.trace.status = response.status;
  ctx.trace.request_id = sanitize_request_id(response.headers.get("x-github-request-id"));
  return response;
}

async function read_response(ctx: Github_Context, request: Api_Request, response: Response): Promise<Api_Response> {
  if (response.status === 304 && request.etag) {
    await discard_body(response);
    return { status: 304, json: null, etag: request.etag, has_next_page: false };
  }
  if (response.status !== request.expect) {
    await discard_body(response);
    throw map_status_to_failure(ctx, request, response);
  }

  let json: unknown;
  try {
    json = JSON.parse(await response.text());
  } catch {
    throw new Report_Failure("gh_bad_response");
  }
  return {
    status: response.status,
    json,
    etag: sanitize_etag(response.headers.get("etag")),
    has_next_page: /<[^>]*>\s*;\s*rel="next"/.test(response.headers.get("link") ?? ""),
  };
}

function map_status_to_failure(ctx: Github_Context, request: Api_Request, response: Response): Report_Failure {
  const { status, headers } = response;
  const now_ms = ctx.deps.now();

  if (status >= 300 && status < 400) return pause(ctx, "gh_redirect", now_ms + GENERIC_PAUSE_MS);
  if (status === 401) return new Report_Failure("gh_unauthorized");
  if (status === 403 || status === 429)
    return pause(ctx, "gh_rate_limited", now_ms + get_limit_pause_ms(headers, now_ms));
  if (status === 404 || status === 410) return pause(ctx, "gh_not_found", now_ms + GENERIC_PAUSE_MS);
  if (status === 422 && request.is_issue_create) {
    ctx.state.creates_paused_until_ms = Math.max(ctx.state.creates_paused_until_ms, now_ms + CREATE_PAUSE_MS);
    return new Report_Failure("gh_create_rejected");
  }
  if (status >= 500) return new Report_Failure("gh_server_error");
  return new Report_Failure("gh_unexpected_status");
}

function pause(ctx: Github_Context, code: string, until_ms: number): Report_Failure {
  ctx.state.paused_until_ms = Math.max(ctx.state.paused_until_ms, until_ms);
  return new Report_Failure(code, 503, Math.ceil((ctx.state.paused_until_ms - ctx.deps.now()) / 1000));
}

function get_limit_pause_ms(headers: Headers, now_ms: number): number {
  const has_retry_after = headers.has("retry-after");
  if (!has_retry_after && headers.get("x-ratelimit-remaining") !== "0") return GENERIC_PAUSE_MS;

  const retry_after_s = parse_seconds(headers.get("retry-after")) ?? 0;
  const reset_s = parse_seconds(headers.get("x-ratelimit-reset"));
  const reset_wait_s = reset_s === null ? 0 : reset_s - Math.floor(now_ms / 1000);
  return Math.min(Math.max(retry_after_s, reset_wait_s, MIN_RATE_LIMIT_PAUSE_S) * 1000, MAX_PAUSE_MS);
}

function assert_can_call(ctx: Github_Context) {
  const now_ms = ctx.deps.now();
  if (ctx.state.paused_until_ms > now_ms) {
    throw new Report_Failure("gh_paused", 503, Math.ceil((ctx.state.paused_until_ms - now_ms) / 1000));
  }
  if (now_ms - ctx.started_at_ms > LAST_CALL_START_MS) throw new Report_Failure("gh_deadline");
}

async function wait_for_turn(ctx: Github_Context, previous: Promise<void>) {
  const remaining_ms = Math.max(0, ctx.started_at_ms + LAST_CALL_START_MS - ctx.deps.now());
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timed_out = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(true), remaining_ms);
  });

  try {
    if (await Promise.race([previous.then(() => false), timed_out])) {
      ctx.trace.stage = "queue";
      throw new Report_Failure("gh_deadline");
    }
  } finally {
    clearTimeout(timer);
  }
}

async function run_spaced_write<T>(ctx: Github_Context, request: Api_Request, write: () => Promise<T>): Promise<T> {
  const { state, deps } = ctx;
  const wait_ms = state.last_write_at_ms + WRITE_GAP_MS - deps.now();
  if (wait_ms > 0) await deps.sleep(wait_ms);
  assert_can_call(ctx);
  note_write(ctx, request);

  try {
    return await write();
  } finally {
    state.last_write_at_ms = deps.now();
  }
}

function note_write(ctx: Github_Context, request: Api_Request) {
  const { state } = ctx;
  const now_ms = ctx.deps.now();
  const since_ms = now_ms - DAY_MS;

  if (request.is_issue_create) {
    state.recent_creates_ms = [...state.recent_creates_ms.filter((sent_ms) => sent_ms >= since_ms), now_ms];
  }
  if (request.issue_number !== undefined) {
    for (const [number, written_ms] of state.issue_writes_ms) {
      if (written_ms < since_ms) state.issue_writes_ms.delete(number);
    }
    state.issue_writes_ms.set(request.issue_number, now_ms);
  }
}

function build_headers(authorization: string, request: Api_Request): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: authorization,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": API_VERSION,
    "User-Agent": USER_AGENT,
  };
  if (request.body !== undefined) headers["Content-Type"] = "application/json";
  if (request.etag) headers["If-None-Match"] = request.etag;
  return headers;
}

function derive_listing(ctx: Github_Context, issues: Github_Issue[]): Tracked_Listing {
  const bot = ctx.config.bot_login.toLowerCase();
  const kill_switch = issues.some(
    (issue) =>
      issue.state === "open" &&
      issue.labels.includes(TRACKED_LABEL) &&
      issue.labels.includes(PAUSE_LABEL) &&
      issue.author_association === "OWNER",
  );
  const tracked = issues.flatMap((issue) => {
    const slugs = issue.author === bot ? parse_issue_slugs(issue.body) : null;
    return slugs ? [{ ...issue, slugs }] : [];
  });
  return { tracked, kill_switch };
}

function upsert_cached_issue(ctx: Github_Context, issue: Github_Issue) {
  const cache = ctx.state.tracked;
  if (!cache) return;
  const others = cache.issues.filter((cached) => cached.number !== issue.number);
  cache.issues = issue.labels.includes(TRACKED_LABEL) ? [...others, issue].sort((a, b) => a.number - b.number) : others;
}

function parse_issue_list(json: unknown): Github_Issue[] {
  const parsed = z.array(Github_Issue_Schema).safeParse(json);
  if (!parsed.success) throw new Report_Failure("gh_bad_response");
  return parsed.data.map(to_issue);
}

function parse_issue(json: unknown): Github_Issue {
  const parsed = Github_Issue_Schema.safeParse(json);
  if (!parsed.success) throw new Report_Failure("gh_bad_response");
  return to_issue(parsed.data);
}

function to_issue(raw: z.infer<typeof Github_Issue_Schema>): Github_Issue {
  return {
    number: raw.number,
    state: raw.state,
    state_reason: raw.state_reason ?? null,
    body: raw.body ?? "",
    author: (raw.user?.login ?? "").toLowerCase(),
    labels: (raw.labels ?? []).map((label) => (typeof label === "string" ? label : label.name).toLowerCase()),
    author_association: raw.author_association ?? "",
    created_at_ms: Date.parse(raw.created_at),
    updated_at_ms: Date.parse(raw.updated_at),
    closed_at_ms: raw.closed_at ? Date.parse(raw.closed_at) : null,
  };
}

async function discard_body(response: Response) {
  await response.body?.cancel().catch(() => undefined);
}

function parse_seconds(value: string | null): number | null {
  return value && /^\d{1,12}$/.test(value.trim()) ? Number(value.trim()) : null;
}

function sanitize_etag(value: string | null): string | null {
  return value && /^(W\/)?"[\x21\x23-\x7e]{1,200}"$/.test(value) ? value : null;
}

function sanitize_request_id(value: string | null): string | null {
  return value && /^[0-9A-Fa-f:]{1,64}$/.test(value) ? value : null;
}
