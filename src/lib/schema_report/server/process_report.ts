import "server-only";
import { ISSUE_SLUGS } from "../report_constants";
import type { Report_Issue_Link, Report_Item, Report_Response, Report_Would_Create } from "../report_wire_schema";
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
  decode_state,
  get_item_slug,
  get_known_row_ids,
  get_row_id,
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

/** One write target: the open issue that covers these groups, or null for one new issue covering all of them. */
type Issue_Job = { issue: Tracked_Issue | null; groups: Item_Group[] };

/** A closed issue that settles the lines it lists (see `get_settling_issues`). */
type Settling_Issue = { number: number; row_ids: Set<string> };

/** How a job ended; `item_count` is how many report lines it carried, so lines left unfiled can be counted. */
type Job_Result =
  | { kind: "filed" | "known"; numbers: number[]; item_count: number }
  | { kind: "busy"; retry_after_s: number; item_count: number }
  | { kind: "skipped"; item_count: number };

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
 * Files validated report items as GitHub issues. An issue covers one or more sections (the export layout counts as
 * one), fixed when it is created, with rows in a hidden state block. Sections an open issue covers update that
 * issue; all other sections go into one new issue, so a report is never split across creates. A closed issue is
 * never reopened: lines it settles are filed nowhere, and its other lines are filed like any other. Per request at
 * most 1 create, 3 PATCHes and 1 duplicate close; issues beyond the budget are skipped and their lines counted as
 * unfiled. Never retries a write. Live mode only.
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

/** The document an empty repository would receive, built without any network access (dry-run mode). */
export function build_dry_run(items: Report_Item[], build: string, now_ms: number): Report_Would_Create[] {
  const slugs = group_items(items).map((group) => group.slug);
  const [first_slug] = slugs;
  if (!first_slug) return [];

  return [
    {
      section: first_slug,
      sections: slugs,
      action: "create",
      title: issue_title(slugs),
      body: render_issue_document(merge_state(null, slugs, items, format_day(now_ms), build)).body,
    },
  ];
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

  const { jobs, settled } = plan_jobs(listing.tracked, group_items(items), ctx.config.build_time_ms);
  const results: Job_Result[] = [];
  for (const job of jobs) {
    try {
      results.push(await process_job(ctx, job, budget, today));
    } catch (error) {
      if (!(error instanceof Report_Failure) || !results.some((result) => result.kind === "filed")) throw error;
      ctx.trace.warning = error.code;
      break;
    }
  }

  await close_extra_duplicate(ctx, budget);
  return summarise(ctx, [...results, ...settled], items.length);
}

/**
 * The new issue first (new drift matters most), then one job per open issue the report touches. Lines a closed issue
 * settles are taken out first and answered by that issue: they are written nowhere.
 */
function plan_jobs(
  tracked: Tracked_Issue[],
  groups: Item_Group[],
  build_time_ms: number,
): { jobs: Issue_Job[]; settled: Job_Result[] } {
  const new_job: Issue_Job = { issue: null, groups: [] };
  const open_jobs: Issue_Job[] = [];
  const settled: Job_Result[] = [];

  for (const group of groups) {
    const settling = get_settling_issues(tracked, group.slug, build_time_ms);
    const settled_by = new Set<number>();
    const items = group.items.filter((item) => {
      const id = get_row_id(item);
      const settler = settling.find((issue) => issue.row_ids.has(id));
      if (settler) settled_by.add(settler.number);
      return !settler;
    });
    if (settled_by.size) {
      settled.push({ kind: "known", numbers: [...settled_by], item_count: group.items.length - items.length });
    }
    if (!items.length) continue;

    const open_issue = find_open_issue(tracked, group.slug);
    const job = open_issue ? open_jobs.find((candidate) => candidate.issue?.number === open_issue.number) : new_job;
    if (job) job.groups.push({ slug: group.slug, items });
    else open_jobs.push({ issue: open_issue, groups: [{ slug: group.slug, items }] });
  }
  return { jobs: new_job.groups.length ? [new_job, ...open_jobs] : open_jobs, settled };
}

/**
 * Closed issues covering the section whose listed lines are not filed again: closed as not planned (those lines are
 * muted), or closed as completed after this build was made (its fix is not deployed yet). A line a completed issue
 * lists comes back in a new issue once a build made after the close still reports it.
 */
function get_settling_issues(tracked: Tracked_Issue[], slug: string, build_time_ms: number): Settling_Issue[] {
  return tracked.flatMap((issue) => {
    if (issue.state !== "closed" || issue.state_reason === "duplicate" || !issue.slugs.includes(slug)) return [];
    const is_muted = issue.state_reason === "not_planned";
    const is_fix_pending = issue.closed_at_ms === null || issue.closed_at_ms >= build_time_ms;
    if (!is_muted && !is_fix_pending) return [];
    return [{ number: issue.number, row_ids: get_known_row_ids(decode_state(issue.body, issue.slugs)) }];
  });
}

async function process_job(ctx: Github_Context, job: Issue_Job, budget: Budget, today: string): Promise<Job_Result> {
  const items = job.groups.flatMap((group) => group.items);
  if (!job.issue) {
    const slugs = job.groups.map((group) => group.slug);
    return create_issue_for(ctx, slugs, items, get_cached_listing(ctx).tracked, budget, today);
  }
  return refresh_open_issue(ctx, job.issue, items, decode_state(job.issue.body, job.issue.slugs), budget, today);
}

/** PATCHes only when the issue would show a new day, build or row, and not within 10 minutes of the last write. */
async function refresh_open_issue(
  ctx: Github_Context,
  issue: Tracked_Issue,
  items: Report_Item[],
  previous: Drift_State | null,
  budget: Budget,
  today: string,
): Promise<Job_Result> {
  const document = render_issue_document(merge_state(previous, issue.slugs, items, today, ctx.config.build));
  const is_cooling_down = ctx.deps.now() - get_last_write_ms(ctx, issue) < COOLDOWN_MS;
  if (!has_visible_change(previous, document.state) || is_cooling_down) {
    return { kind: "known", numbers: [issue.number], item_count: items.length };
  }
  if (budget.patches === 0) return { kind: "skipped", item_count: items.length };

  budget.patches -= 1;
  const updated = await update_issue(ctx, issue.number, { body: document.body });
  return { kind: "filed", numbers: [updated.number], item_count: items.length };
}

async function create_issue_for(
  ctx: Github_Context,
  slugs: string[],
  items: Report_Item[],
  tracked: Tracked_Issue[],
  budget: Budget,
  today: string,
): Promise<Job_Result> {
  if (budget.creates === 0) return { kind: "skipped", item_count: items.length };

  budget.creates_blocked_s ??= await get_create_block_s(ctx, tracked);
  if (budget.creates_blocked_s !== null) {
    return { kind: "busy", retry_after_s: budget.creates_blocked_s, item_count: items.length };
  }

  budget.creates -= 1;
  const document = render_issue_document(merge_state(null, slugs, items, today, ctx.config.build));
  const created = await create_issue(ctx, issue_title(slugs), document.body);
  const filed: Job_Result = { kind: "filed", numbers: [created.number], item_count: items.length };

  try {
    const labelled = created.labels.includes(TRACKED_LABEL) ? created : await add_tracked_label(ctx, created);
    if (!labelled.labels.includes(TRACKED_LABEL)) {
      ctx.state.creates_paused_until_ms = ctx.deps.now() + LABEL_PAUSE_MS;
      ctx.trace.warning = "gh_label_missing";
      return filed;
    }
    return await reconcile_create(ctx, slugs, created.number, items.length, budget);
  } catch (error) {
    if (!(error instanceof Report_Failure)) throw error;
    ctx.trace.warning = error.code;
    return filed;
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

/**
 * After a create, another instance may have filed the same sections first. When earlier open issues cover every
 * section of ours, ours closes as a duplicate and the report points at them; the next report folds its rows into them.
 */
async function reconcile_create(
  ctx: Github_Context,
  slugs: string[],
  number: number,
  item_count: number,
  budget: Budget,
): Promise<Job_Result> {
  const { tracked } = await list_tracked_issues(ctx, true);
  const earlier = tracked.filter((issue) => issue.number < number);
  const winners = slugs.map((slug) => find_open_issue(earlier, slug));
  if (winners.some((winner) => !winner) || budget.closes === 0) return { kind: "filed", numbers: [number], item_count };

  budget.closes -= 1;
  await update_issue(ctx, number, { state: "closed", state_reason: "duplicate" });
  const winner_numbers = [...new Set(winners.flatMap((winner) => (winner ? [winner.number] : [])))];
  return { kind: "filed", numbers: winner_numbers, item_count };
}

/** Closes the newest open issue whose every section an older open issue already covers (one per request). */
async function close_extra_duplicate(ctx: Github_Context, budget: Budget) {
  if (budget.closes === 0) return;
  const open = get_cached_listing(ctx).tracked.filter((issue) => issue.state === "open");

  for (const issue of [...open].sort((a, b) => b.number - a.number)) {
    const older = open.filter((other) => other.number < issue.number);
    if (!issue.slugs.every((slug) => older.some((other) => other.slugs.includes(slug)))) continue;

    budget.closes -= 1;
    try {
      await update_issue(ctx, issue.number, { state: "closed", state_reason: "duplicate" });
    } catch (error) {
      if (!(error instanceof Report_Failure)) throw error;
      ctx.trace.warning = error.code;
    }
    return;
  }
}

function summarise(ctx: Github_Context, results: Job_Result[], total_items: number): Process_Outcome {
  const answered = results.flatMap((result) => (result.kind === "filed" || result.kind === "known" ? [result] : []));
  const issues = get_issue_links(ctx, [...new Set(answered.flatMap((result) => result.numbers))]);
  const unfiled = total_items - answered.reduce((sum, result) => sum + result.item_count, 0);

  if (results.some((result) => result.kind === "filed")) {
    return {
      http_status: 200,
      response: { result: "filed", issues, unfiled },
      retry_after_s: null,
      log: build_log(ctx, "filed"),
    };
  }
  if (answered.length) {
    return {
      http_status: 200,
      response: { result: "already_known", issues, unfiled },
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

/** Links to the issues the report went into, each with the sections it covers (`section` is the first of them). */
function get_issue_links(ctx: Github_Context, numbers: number[]): Report_Issue_Link[] {
  const { tracked } = get_cached_listing(ctx);
  return numbers.map((number) => {
    const slugs = tracked.find((issue) => issue.number === number)?.slugs ?? [];
    return { section: slugs[0] ?? "", sections: slugs, url: issue_url(ctx, number) };
  });
}

/** The oldest open issue covering the section. */
function find_open_issue(tracked: Tracked_Issue[], slug: string): Tracked_Issue | null {
  const candidates = tracked.filter((issue) => issue.state === "open" && issue.slugs.includes(slug));
  return candidates.reduce<Tracked_Issue | null>(
    (lowest, issue) => (!lowest || issue.number < lowest.number ? issue : lowest),
    null,
  );
}

function group_items(items: Report_Item[]): Item_Group[] {
  const by_slug = new Map<string, Report_Item[]>();
  for (const item of items) {
    const slug = get_item_slug(item);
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
