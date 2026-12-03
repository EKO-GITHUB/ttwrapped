import "server-only";
import { EXPORT_LAYOUT_SLUG, ISSUE_SLUGS, section_slug } from "../report_constants";
import type { Report_Item, Report_Response, Report_Would_Create } from "../report_wire_schema";
import {
  type Github_Context,
  type Github_Deps,
  type Github_State,
  Report_Failure,
  TRACKED_LABEL,
  type Tracked_Issue,
  add_tracked_label,
  create_github_context,
  create_issue,
  get_cached_listing,
  get_last_write_ms,
  get_recent_bot_creates,
  issue_url,
  list_tracked_issues,
  run_exclusive,
  update_issue,
} from "./github_client";
import {
  type Drift_State,
  add_reopened_build,
  count_new_rows,
  decode_state,
  has_visible_change,
  issue_title,
  merge_state,
  render_issue_document,
} from "./issue_document";
import type { Github_Config } from "./report_config";

export type Process_Options = { state?: Github_State; deps?: Partial<Github_Deps> };

export type Process_Log = { r: string; at: string | null; w: string | null; gh: number | null; ghreq: string | null };

export type Process_Outcome = {
  http_status: 200 | 429 | 503;
  response: Report_Response;
  retry_after_s: number | null;
  log: Process_Log;
};

type Item_Group = { slug: string; items: Report_Item[] };

type Group_Result =
  | { kind: "filed" | "known"; slug: string; number: number }
  | { kind: "busy"; slug: string; retry_after_s: number }
  | { kind: "skipped"; slug: string };

/** What this request may still write. `creates_blocked_s` remembers a busy create check for the later groups. */
type Budget = { creates: number; patches: number; closes: number; creates_blocked_s: number | null };

const CREATE_BUDGET = 1;
const PATCH_BUDGET = 3;
const CLOSE_BUDGET = 1;
const COOLDOWN_MS = 10 * 60 * 1000;
const MAX_CREATES_PER_DAY = 4;
const MAX_OPEN_TRACKED = 12;
const GUARD_RETRY_AFTER_S = 60 * 60;
const LABEL_PAUSE_MS = 60 * 60 * 1000;

/**
 * Files validated report items as GitHub issues: one issue per section plus one for the export layout, with
 * rows in a hidden state block. Per request at most 1 create, 3 PATCHes (reopens included) and 1 duplicate close;
 * groups beyond the budget are skipped (lossy by design). Never retries a write. Live mode only.
 * Requests on one instance run one at a time, so the limits are checked against the writes made before them.
 */
export async function process_report(
  items: Report_Item[],
  config: Github_Config,
  options: Process_Options = {},
): Promise<Process_Outcome> {
  const ctx = create_github_context(config, options);
  try {
    return await run_exclusive(ctx, () => run_report(ctx, items));
  } catch (error) {
    const failure = error instanceof Report_Failure ? error : null;
    const code = failure?.code ?? "exception";
    return {
      http_status: 503,
      response: failure?.retry_after_s
        ? { error: "unavailable", retry_after: failure.retry_after_s }
        : { error: "unavailable" },
      retry_after_s: failure?.retry_after_s ?? null,
      log: build_log(ctx, code, ctx.trace.stage),
    };
  }
}

/** The documents an empty repository would receive, built without any network access (dry-run mode). */
export function build_dry_run(items: Report_Item[], build: string, now_ms: number): Report_Would_Create[] {
  const today = format_day(now_ms);
  return group_items(items)
    .slice(0, CREATE_BUDGET)
    .map((group) => ({
      section: group.slug,
      action: "create",
      title: issue_title(group.slug),
      body: render_issue_document(merge_state(null, group.slug, group.items, today, build)).body,
    }));
}

async function run_report(ctx: Github_Context, items: Report_Item[]): Promise<Process_Outcome> {
  const budget: Budget = {
    creates: CREATE_BUDGET,
    patches: PATCH_BUDGET,
    closes: CLOSE_BUDGET,
    creates_blocked_s: null,
  };
  const today = format_day(ctx.deps.now());

  const listing = await list_tracked_issues(ctx);
  if (listing.kill_switch) throw new Report_Failure("gh_kill_switch");

  const results: Group_Result[] = [];
  for (const group of group_items(items)) {
    try {
      results.push(await process_group(ctx, group, budget, today));
    } catch (error) {
      if (!(error instanceof Report_Failure) || !results.some((result) => result.kind === "filed")) throw error;
      ctx.trace.warning = error.code;
      break;
    }
  }

  await close_extra_duplicate(ctx, budget);
  return summarise(ctx, results);
}

async function process_group(ctx: Github_Context, group: Item_Group, budget: Budget, today: string) {
  const { tracked } = get_cached_listing(ctx);
  const canonical = find_canonical(tracked, group.slug);
  if (!canonical) return create_group_issue(ctx, group, tracked, budget, today);

  const previous = decode_state(canonical.body, group.slug);
  return canonical.state === "open"
    ? refresh_open_issue(ctx, group, canonical, previous, budget, today)
    : reopen_closed_issue(ctx, group, canonical, previous, count_new_rows(previous, group.items), budget, today);
}

/** PATCHes only when the issue would show a new day, build or row, and not within 10 minutes of the last write. */
async function refresh_open_issue(
  ctx: Github_Context,
  group: Item_Group,
  issue: Tracked_Issue,
  previous: Drift_State | null,
  budget: Budget,
  today: string,
): Promise<Group_Result> {
  const document = render_issue_document(merge_state(previous, group.slug, group.items, today, ctx.config.build));
  const is_cooling_down = ctx.deps.now() - get_last_write_ms(ctx, issue) < COOLDOWN_MS;
  if (!has_visible_change(previous, document.state) || is_cooling_down) {
    return { kind: "known", slug: group.slug, number: issue.number };
  }
  if (budget.patches === 0) return { kind: "skipped", slug: group.slug };

  budget.patches -= 1;
  const updated = await update_issue(ctx, issue.number, { body: document.body });
  return { kind: "filed", slug: group.slug, number: updated.number };
}

/**
 * Closed as not planned: the listed rows are muted, only new rows reopen it. Closed as completed: new rows reopen
 * it, and so does a close that predates this build (the fix did not hold). Either way at most once per build.
 */
async function reopen_closed_issue(
  ctx: Github_Context,
  group: Item_Group,
  issue: Tracked_Issue,
  previous: Drift_State | null,
  new_rows: number,
  budget: Budget,
  today: string,
): Promise<Group_Result> {
  const { build, build_time_ms } = ctx.config;
  const was_reopened_for_build = previous?.reopened_builds.includes(build) ?? false;
  const fix_did_not_hold =
    issue.state_reason !== "not_planned" && issue.closed_at_ms !== null && issue.closed_at_ms < build_time_ms;
  const should_reopen = !was_reopened_for_build && (new_rows > 0 || fix_did_not_hold);
  if (!should_reopen) return { kind: "known", slug: group.slug, number: issue.number };
  if (budget.patches === 0) return { kind: "skipped", slug: group.slug };

  budget.patches -= 1;
  const merged = add_reopened_build(merge_state(previous, group.slug, group.items, today, build), build);
  const document = render_issue_document(merged);
  const updated = await update_issue(ctx, issue.number, {
    state: "open",
    state_reason: "reopened",
    body: document.body,
  });
  return { kind: "filed", slug: group.slug, number: updated.number };
}

async function create_group_issue(
  ctx: Github_Context,
  group: Item_Group,
  tracked: Tracked_Issue[],
  budget: Budget,
  today: string,
): Promise<Group_Result> {
  if (budget.creates === 0) return { kind: "skipped", slug: group.slug };

  budget.creates_blocked_s ??= await get_create_block_s(ctx, tracked);
  if (budget.creates_blocked_s !== null) {
    return { kind: "busy", slug: group.slug, retry_after_s: budget.creates_blocked_s };
  }

  budget.creates -= 1;
  const document = render_issue_document(merge_state(null, group.slug, group.items, today, ctx.config.build));
  const created = await create_issue(ctx, issue_title(group.slug), document.body);

  try {
    const labelled = created.labels.includes(TRACKED_LABEL) ? created : await add_tracked_label(ctx, created);
    if (!labelled.labels.includes(TRACKED_LABEL)) {
      ctx.state.creates_paused_until_ms = ctx.deps.now() + LABEL_PAUSE_MS;
      ctx.trace.warning = "gh_label_missing";
      return { kind: "filed", slug: group.slug, number: created.number };
    }
    return await reconcile_create(ctx, group.slug, created.number, budget);
  } catch (error) {
    if (!(error instanceof Report_Failure)) throw error;
    ctx.trace.warning = error.code;
    return { kind: "filed", slug: group.slug, number: created.number };
  }
}

/** Seconds until a create may be tried again, or null when creating is allowed now. At most one guard call. */
async function get_create_block_s(ctx: Github_Context, tracked: Tracked_Issue[]): Promise<number | null> {
  const now_ms = ctx.deps.now();
  if (ctx.state.creates_paused_until_ms > now_ms) return Math.ceil((ctx.state.creates_paused_until_ms - now_ms) / 1000);

  const open_count = tracked.filter((issue) => issue.state === "open").length;
  if (open_count >= MAX_OPEN_TRACKED) return GUARD_RETRY_AFTER_S;

  const recent = await get_recent_bot_creates(ctx);
  return recent.count >= MAX_CREATES_PER_DAY || recent.is_uncertain ? GUARD_RETRY_AFTER_S : null;
}

async function reconcile_create(
  ctx: Github_Context,
  slug: string,
  number: number,
  budget: Budget,
): Promise<Group_Result> {
  const { tracked } = await list_tracked_issues(ctx, true);
  const winner = find_canonical(
    tracked.filter((issue) => issue.number < number),
    slug,
  );
  if (!winner || budget.closes === 0) return { kind: "filed", slug, number };

  budget.closes -= 1;
  await update_issue(ctx, number, { state: "closed", state_reason: "duplicate" });
  return { kind: "filed", slug, number: winner.number };
}

async function close_extra_duplicate(ctx: Github_Context, budget: Budget) {
  if (budget.closes === 0) return;
  const { tracked } = get_cached_listing(ctx);

  for (const slug of ISSUE_SLUGS) {
    const open = tracked.filter((issue) => issue.slug === slug && issue.state === "open");
    if (open.length < 2) continue;

    budget.closes -= 1;
    const newest = open.reduce((a, b) => (b.number > a.number ? b : a));
    try {
      await update_issue(ctx, newest.number, { state: "closed", state_reason: "duplicate" });
    } catch (error) {
      if (!(error instanceof Report_Failure)) throw error;
      ctx.trace.warning = error.code;
    }
    return;
  }
}

function summarise(ctx: Github_Context, results: Group_Result[]): Process_Outcome {
  const issues = results.flatMap((result) =>
    result.kind === "filed" || result.kind === "known"
      ? [{ section: result.slug, url: issue_url(ctx, result.number) }]
      : [],
  );

  if (results.some((result) => result.kind === "filed")) {
    return {
      http_status: 200,
      response: { result: "filed", issues },
      retry_after_s: null,
      log: build_log(ctx, "filed"),
    };
  }
  if (results.some((result) => result.kind === "known")) {
    return {
      http_status: 200,
      response: { result: "already_known", issues },
      retry_after_s: null,
      log: build_log(ctx, "already_known"),
    };
  }

  const busy = results.find((result) => result.kind === "busy");
  if (busy) {
    return {
      http_status: 429,
      response: { error: "busy", retry_after: busy.retry_after_s },
      retry_after_s: busy.retry_after_s,
      log: build_log(ctx, "busy"),
    };
  }
  return { http_status: 503, response: { error: "unavailable" }, retry_after_s: null, log: build_log(ctx, "skipped") };
}

function find_canonical(tracked: Tracked_Issue[], slug: string): Tracked_Issue | null {
  const candidates = tracked.filter((issue) => issue.slug === slug && issue.state_reason !== "duplicate");
  return candidates.reduce<Tracked_Issue | null>(
    (lowest, issue) => (!lowest || issue.number < lowest.number ? issue : lowest),
    null,
  );
}

function group_items(items: Report_Item[]): Item_Group[] {
  const by_slug = new Map<string, Report_Item[]>();
  for (const item of items) {
    const slug = "section" in item ? section_slug(item.section) : EXPORT_LAYOUT_SLUG;
    by_slug.set(slug, [...(by_slug.get(slug) ?? []), item]);
  }
  return ISSUE_SLUGS.flatMap((slug) => {
    const group_items = by_slug.get(slug);
    return group_items ? [{ slug, items: group_items }] : [];
  });
}

function build_log(ctx: Github_Context, r: string, at: string | null = null): Process_Log {
  return { r, at, w: ctx.trace.warning, gh: ctx.trace.status, ghreq: ctx.trace.request_id };
}

function format_day(now_ms: number): string {
  return new Date(now_ms).toISOString().slice(0, 10);
}
