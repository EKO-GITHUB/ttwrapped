import assert from "node:assert/strict";
import { verify } from "node:crypto";
import { beforeEach, describe, test } from "node:test";
import { z } from "zod";
import { ISSUE_SLUGS, SECTION_NAMES } from "@/lib/schema_report/report_constants";
import type { Report_Item } from "@/lib/schema_report/report_wire_schema";
import { type Github_State, create_github_state } from "@/lib/schema_report/server/github_client";
import {
  type Drift_State,
  MAX_NEW_ROWS_PER_WRITE,
  MAX_ROWS,
  decode_state,
  merge_state,
  render_issue_body,
  render_issue_document,
} from "@/lib/schema_report/server/issue_document";
import { process_report } from "@/lib/schema_report/server/process_report";
import type { Github_Config } from "@/lib/schema_report/server/report_config";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";
import {
  BOT_LOGIN,
  type Fake_Clock,
  type Fake_Issue,
  OWNER_LOGIN,
  REPO,
  create_clock,
  create_fake_github,
  create_test_config,
  get_test_key,
  json,
} from "./fake_github";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const DATE_ITEM: Report_Item = {
  kind: "invalid_subsection",
  section: "Your Activity",
  path: ["Watch History", "VideoList", "[]", "Date"],
  received: "number",
};
const FOLLOWER_ITEM: Report_Item = { kind: "unknown_key", section: "Your Activity", path: ["Follower"], count: 2 };
const COMMENT_ITEM: Report_Item = { kind: "missing_section", section: "Comment", received: "undefined" };

let clock: Fake_Clock;
let fake: ReturnType<typeof create_fake_github>;
let state: Github_State;

beforeEach(() => {
  clock = create_clock();
  fake = create_fake_github(clock);
  state = create_github_state();
});

function run(items: Report_Item[], config: Github_Config = create_test_config()) {
  return process_report(items, config, { state, deps: { fetch: fake.fetch, now: clock.now, sleep: clock.sleep } });
}

function seed_tracked(slugs: string | string[], items: Report_Item[], overrides: Partial<Fake_Issue> = {}) {
  const body = render_issue_document(merge_state(null, [slugs].flat(), items, "2026-11-30", "0000aaa")).body;
  return fake.add_issue({
    body,
    created_at: new Date(clock.now_ms - 3 * DAY).toISOString(),
    updated_at: new Date(clock.now_ms - HOUR).toISOString(),
    ...overrides,
  });
}

describe("process_report against a fake GitHub", () => {
  test("the first report creates exactly one issue with an App token scoped to the repo", async () => {
    const outcome = await run([DATE_ITEM, FOLLOWER_ITEM]);

    assert.equal(outcome.http_status, 200);
    assert.deepEqual(outcome.response, {
      result: "filed",
      unfiled: 0,
      issues: [{ section: "your-activity", sections: ["your-activity"], url: `https://github.com/${REPO}/issues/1` }],
    });
    assert.deepEqual(outcome.log, { r: "filed", at: null, w: null, gh: 200, ghreq: "ABCD:1234:5678" });

    assert.equal(fake.issues.length, 1);
    const [issue] = fake.issues;
    assert.ok(issue);
    assert.equal(issue.title, "Schema drift: Your Activity");
    assert.deepEqual(issue.labels, [{ name: "schema-drift" }]);
    assert.ok(issue.body.startsWith("<!-- ttwrapped:schema-drift:v2 sections=your-activity -->"));
    assert.equal(decode_state(issue.body, ["your-activity"])?.rows.length, 2);

    assert.deepEqual(
      fake.calls.map((call) => `${call.method} ${call.path.split("?")[0]}`),
      [
        "POST /app/installations/4242/access_tokens",
        `GET /repos/${REPO}/issues`,
        `GET /repos/${REPO}/issues`,
        `POST /repos/${REPO}/issues`,
        `GET /repos/${REPO}/issues`,
      ],
    );

    const [token_call] = fake.calls;
    assert.ok(token_call);
    assert.deepEqual(token_call.body, { repository_ids: [777], permissions: { issues: "write" } });
    assert_valid_jwt(token_call.headers.authorization);

    for (const call of fake.calls) {
      assert.equal(call.headers.accept, "application/vnd.github+json");
      assert.equal(call.headers["x-github-api-version"], "2026-03-10");
      assert.equal(call.headers["user-agent"], "ttwrapped-schema-report");
      assert.equal(call.init.cache, "no-store");
      assert.equal(call.init.redirect, "manual");
      assert.ok(call.init.signal instanceof AbortSignal);
    }
    for (const call of fake.calls.slice(1)) assert.match(call.headers.authorization ?? "", /^Bearer ghs_fake/);
  });

  test("a repeat within the cooldown writes nothing, even with new rows", async () => {
    await run([DATE_ITEM]);
    const writes_after_create = fake.writes().length;

    clock.now_ms += MINUTE;
    const same = await run([DATE_ITEM]);
    assert.equal(same.response && "result" in same.response && same.response.result, "already_known");

    const with_new_row = await run([DATE_ITEM, FOLLOWER_ITEM]);
    assert.deepEqual(with_new_row.response, {
      result: "already_known",
      unfiled: 0,
      issues: [{ section: "your-activity", sections: ["your-activity"], url: `https://github.com/${REPO}/issues/1` }],
    });
    assert.equal(fake.writes().length, writes_after_create);
    assert.ok(
      fake.calls.some((call) => call.headers["if-none-match"]),
      "revalidates the list with its ETag",
    );
  });

  test("a new UTC day patches the issue once", async () => {
    await run([DATE_ITEM]);
    clock.now_ms += DAY;

    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.response && "result" in outcome.response && outcome.response.result, "filed");

    const patches = fake.writes().filter((call) => call.method === "PATCH");
    assert.equal(patches.length, 1);
    const decoded = decode_state(issue_at(0).body, ["your-activity"]);
    assert.equal(decoded?.days_seen, 2);
    assert.equal(decoded?.last_seen, "2026-12-04");
    assert.equal(decoded?.rows[0]?.days, 2);

    clock.now_ms += MINUTE;
    await run([DATE_ITEM]);
    assert.equal(fake.writes().filter((call) => call.method === "PATCH").length, 1);
  });

  test("an issue closed as completed after this build was made is left alone", async () => {
    await run([DATE_ITEM]);
    close_issue(1, "completed", clock.now_ms);
    clock.now_ms += HOUR;
    const writes_before = fake.writes().length;

    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.response && "result" in outcome.response && outcome.response.result, "already_known");
    assert.equal(fake.writes().length, writes_before);
    assert.equal(issue_at(0).state, "closed");
  });

  test("rows a build made after a completed close still reports go into a new issue; the closed one stays closed", async () => {
    await run([DATE_ITEM]);
    close_issue(1, "completed", clock.now_ms);
    clock.now_ms += HOUR;

    const newer_build = create_test_config({ build: "def5678", build_time_ms: clock.now_ms - MINUTE });
    const outcome = await run([DATE_ITEM], newer_build);
    assert.deepEqual(outcome.response, {
      result: "filed",
      unfiled: 0,
      issues: [{ section: "your-activity", sections: ["your-activity"], url: `https://github.com/${REPO}/issues/2` }],
    });
    assert.equal(issue_at(0).state, "closed");
    assert.equal(issue_at(0).state_reason, "completed");
    assert.equal(issue_at(1).state, "open", "not closed as a duplicate of the closed issue");
    assert.equal(decode_state(issue_at(1).body, ["your-activity"])?.rows.length, 1);

    close_issue(2, "completed", clock.now_ms);
    clock.now_ms += HOUR;
    const again = await run([DATE_ITEM], newer_build);
    assert.equal(again.response && "result" in again.response && again.response.result, "already_known");
    assert.equal(fake.issues.length, 2);
    assert_never_reopened();
  });

  test("closed as not planned mutes the listed rows; new rows go into a new issue without them", async () => {
    await run([DATE_ITEM]);
    close_issue(1, "not_planned", clock.now_ms - 2 * DAY);
    clock.now_ms += HOUR;

    const muted = await run([DATE_ITEM]);
    assert.equal(muted.response && "result" in muted.response && muted.response.result, "already_known");
    assert.equal(fake.issues.length, 1);

    const with_new = await run([DATE_ITEM, FOLLOWER_ITEM]);
    assert.deepEqual(with_new.response, {
      result: "filed",
      unfiled: 0,
      issues: [
        { section: "your-activity", sections: ["your-activity"], url: `https://github.com/${REPO}/issues/2` },
        { section: "your-activity", sections: ["your-activity"], url: `https://github.com/${REPO}/issues/1` },
      ],
    });
    assert.equal(issue_at(0).state, "closed");
    assert.deepEqual(
      decode_state(issue_at(1).body, ["your-activity"])?.rows.map((row) => row.kind),
      ["unknown_key"],
    );

    clock.now_ms += DAY;
    await run([DATE_ITEM, FOLLOWER_ITEM]);
    const open_state = decode_state(issue_at(1).body, ["your-activity"]);
    assert.equal(open_state?.days_seen, 2, "the open issue is updated");
    assert.equal(open_state?.rows.length, 1, "the muted row stays out of it");
    assert_never_reopened();
  });

  test("the owner's kill-switch issue stops all writes", async () => {
    fake.add_issue({
      body: "Pause schema drift reports",
      user: { login: OWNER_LOGIN },
      author_association: "OWNER",
      labels: [{ name: "schema-drift" }, { name: "schema-drift-paused" }],
    });

    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.http_status, 503);
    assert.deepEqual(outcome.response, { error: "unavailable" });
    assert.equal(outcome.log.r, "gh_kill_switch");
    assert.equal(fake.writes().length, 0);
  });

  test("a kill-switch label from someone other than the owner is ignored", async () => {
    fake.add_issue({
      body: "Pause please",
      user: { login: "stranger" },
      author_association: "CONTRIBUTOR",
      labels: [{ name: "schema-drift" }, { name: "schema-drift-paused" }],
    });
    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.http_status, 200);
  });

  test("403 with retry-after pauses the instance without further calls", async () => {
    let blocked = true;
    fake.intercept((call) => {
      if (!blocked || call.method !== "GET") return null;
      blocked = false;
      return json(403, { message: "secondary rate limit" }, { "retry-after": "120" });
    });

    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.http_status, 503);
    assert.deepEqual(outcome.response, { error: "unavailable", retry_after: 120 });
    assert.equal(outcome.retry_after_s, 120);
    assert.equal(outcome.log.r, "gh_rate_limited");
    assert.equal(outcome.log.at, "list");

    const calls_before = fake.calls.length;
    clock.now_ms += 30 * 1000;
    const paused = await run([DATE_ITEM]);
    assert.equal(paused.log.r, "gh_paused");
    assert.deepEqual(paused.response, { error: "unavailable", retry_after: 90 });
    assert.equal(fake.calls.length, calls_before);

    clock.now_ms += 91 * 1000;
    const resumed = await run([DATE_ITEM]);
    assert.equal(resumed.http_status, 200);
  });

  test("403 without rate-limit headers pauses for 10 minutes; an exhausted quota waits for the reset", async () => {
    fake.intercept((call) => (call.method === "GET" ? json(403, { message: "Resource not accessible" }) : null));
    await run([DATE_ITEM]);
    assert.equal(state.paused_until_ms, clock.now_ms + 10 * MINUTE);

    const second_state = create_github_state();
    const reset_s = Math.floor(clock.now_ms / 1000) + 900;
    const second_fake = create_fake_github(clock);
    second_fake.intercept(() => json(403, {}, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(reset_s) }));
    await process_report([DATE_ITEM], create_test_config(), {
      state: second_state,
      deps: { fetch: second_fake.fetch, now: clock.now, sleep: clock.sleep },
    });
    assert.equal(second_state.paused_until_ms, reset_s * 1000);
  });

  test("a redirect fails closed and pauses instead of being followed", async () => {
    fake.intercept((call) =>
      call.method === "POST" && call.path === `/repos/${REPO}/issues`
        ? new Response(null, { status: 301, headers: { location: "https://api.github.com/repositories/1/issues" } })
        : null,
    );

    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.http_status, 503);
    assert.equal(outcome.log.r, "gh_redirect");
    assert.equal(outcome.log.at, "create");
    assert.equal(state.paused_until_ms, clock.now_ms + 10 * MINUTE);
    assert.equal(fake.calls.filter((call) => call.method === "POST" && call.path.endsWith("/issues")).length, 1);
    assert.equal(fake.issues.length, 0);
  });

  test("the label-independent guard blocks a 5th create within 24 hours", async () => {
    for (let index = 0; index < 4; index++) {
      fake.add_issue({
        body: "label was removed",
        labels: [],
        created_at: new Date(clock.now_ms - 2 * HOUR).toISOString(),
      });
    }

    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.http_status, 429);
    assert.deepEqual(outcome.response, { error: "busy", retry_after: 3600 });
    assert.equal(outcome.log.r, "busy");
    assert.equal(fake.writes().length, 0);

    clock.now_ms += DAY;
    const later = await run([DATE_ITEM]);
    assert.equal(later.http_status, 200);
    assert.equal(fake.issues.length, 5);
  });

  test("the guard fails closed when 30 issues from the last day hide older ones", async () => {
    for (let index = 0; index < 30; index++) {
      fake.add_issue({ body: "busy repo", labels: [], user: { login: "someone" } });
    }
    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.http_status, 429);
    assert.equal(fake.writes().length, 0);
  });

  test("12 open tracked issues block any further create", async () => {
    const other_slugs = ISSUE_SLUGS.filter((slug) => slug !== "your-activity");
    for (const slug of [...other_slugs, "comment"]) seed_tracked(slug, []);
    assert.equal(fake.issues.length, 12);

    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.http_status, 429);
    assert.equal(fake.calls.filter((call) => call.path.includes("direction=desc")).length, 0, "no guard call needed");
    assert.equal(fake.writes().filter((call) => call.method === "POST").length, 0);
  });

  test("concurrent creates reconcile: the lower number wins and ours closes as a duplicate", async () => {
    let competitor_number = 0;
    fake.on_before_create(() => {
      if (competitor_number) return;
      competitor_number = seed_tracked("your-activity", [DATE_ITEM]).number;
    });

    const outcome = await run([DATE_ITEM]);
    assert.deepEqual(outcome.response, {
      result: "filed",
      unfiled: 0,
      issues: [{ section: "your-activity", sections: ["your-activity"], url: `https://github.com/${REPO}/issues/1` }],
    });
    assert.equal(issue_at(1).state, "closed");
    assert.equal(issue_at(1).state_reason, "duplicate");
    assert.equal(issue_at(0).state, "open");

    clock.now_ms += DAY;
    await run([DATE_ITEM, FOLLOWER_ITEM]);
    const winner_state = decode_state(issue_at(0).body, ["your-activity"]);
    assert.equal(winner_state?.rows.length, 2, "the next report folds rows into the winner");
  });

  test("housekeeping closes the newer of two open issues for one section", async () => {
    seed_tracked("your-activity", [DATE_ITEM]);
    seed_tracked("your-activity", [DATE_ITEM]);

    await run([COMMENT_ITEM]);
    assert.equal(issue_at(0).state, "open");
    assert.equal(issue_at(1).state, "closed");
    assert.equal(issue_at(1).state_reason, "duplicate");
  });

  test("housekeeping keeps a newer issue open while it covers a section no older issue covers", async () => {
    seed_tracked("your-activity", [DATE_ITEM]);
    seed_tracked(["comment", "your-activity"], [COMMENT_ITEM, DATE_ITEM]);
    seed_tracked(["comment", "your-activity"], [COMMENT_ITEM, DATE_ITEM]);

    await run([{ kind: "missing_section", section: "Post", received: "null" }]);
    assert.equal(issue_at(0).state, "open");
    assert.equal(issue_at(1).state, "open");
    assert.equal(issue_at(2).state_reason, "duplicate");
  });

  test("a report covering sections no issue covers yet files every line in one new issue", async () => {
    const items: Report_Item[] = [
      ...SECTION_NAMES.slice(0, 4).map((section): Report_Item => ({
        kind: "missing_section",
        section,
        received: "null",
      })),
      DATE_ITEM,
      FOLLOWER_ITEM,
      { kind: "unknown_section", count: 2 },
    ];
    const slugs = ["ads-and-data", "app-settings", "comment", "direct-message", "your-activity", "export-layout"];

    const outcome = await run(items);
    assert.deepEqual(outcome.response, {
      result: "filed",
      unfiled: 0,
      issues: [{ section: "ads-and-data", sections: slugs, url: `https://github.com/${REPO}/issues/1` }],
    });
    assert.equal(fake.issues.length, 1);
    assert.equal(
      issue_at(0).title,
      "Schema drift: Ads and data, App Settings, Comment and 2 more (new fields in 1 other section)",
    );
    assert.equal(decode_state(issue_at(0).body, slugs)?.rows.length, items.length);
  });

  test("sections an issue covers update it, the others go into one new issue, and later reports find both", async () => {
    seed_tracked("comment", [COMMENT_ITEM]);
    clock.now_ms += DAY;
    const profile_item: Report_Item = { kind: "unknown_key", section: "Profile", path: [], count: 1 };

    const outcome = await run([COMMENT_ITEM, DATE_ITEM, profile_item]);
    assert.deepEqual(outcome.response, {
      result: "filed",
      unfiled: 0,
      issues: [
        { section: "profile", sections: ["profile", "your-activity"], url: `https://github.com/${REPO}/issues/2` },
        { section: "comment", sections: ["comment"], url: `https://github.com/${REPO}/issues/1` },
      ],
    });
    assert.equal(fake.writes().filter((call) => call.method === "PATCH").length, 1);
    assert.equal(decode_state(issue_at(0).body, ["comment"])?.days_seen, 2);

    clock.now_ms += DAY;
    const later = await run([{ kind: "missing_section", section: "Profile", received: "null" }, DATE_ITEM]);
    assert.equal(later.response && "result" in later.response && later.response.result, "filed");
    assert.equal(fake.issues.length, 2);
    assert.equal(decode_state(issue_at(1).body, ["profile", "your-activity"])?.rows.length, 3);
  });

  test("when creating is blocked, lines for existing issues are still filed and the rest is counted as unfiled", async () => {
    seed_tracked("comment", [COMMENT_ITEM]);
    clock.now_ms += DAY;
    for (let index = 0; index < 4; index++) {
      fake.add_issue({ body: "x", labels: [], created_at: new Date(clock.now_ms - 2 * HOUR).toISOString() });
    }

    const outcome = await run([COMMENT_ITEM, DATE_ITEM, FOLLOWER_ITEM]);
    assert.equal(outcome.http_status, 200);
    assert.deepEqual(outcome.response, {
      result: "filed",
      unfiled: 2,
      issues: [{ section: "comment", sections: ["comment"], url: `https://github.com/${REPO}/issues/1` }],
    });
    assert.equal(fake.writes().filter((call) => call.method === "POST").length, 0);
  });

  test("a combined create closes as a duplicate when earlier issues already cover all of its sections", async () => {
    fake.on_before_create(() => {
      if (fake.issues.length) return;
      seed_tracked("comment", [COMMENT_ITEM]);
      seed_tracked("your-activity", [DATE_ITEM]);
    });

    const outcome = await run([COMMENT_ITEM, DATE_ITEM]);
    assert.deepEqual(outcome.response, {
      result: "filed",
      unfiled: 0,
      issues: [
        { section: "comment", sections: ["comment"], url: `https://github.com/${REPO}/issues/1` },
        { section: "your-activity", sections: ["your-activity"], url: `https://github.com/${REPO}/issues/2` },
      ],
    });
    assert.equal(issue_at(2).state, "closed");
    assert.equal(issue_at(2).state_reason, "duplicate");
  });

  test("a combined create stays open when an earlier issue covers only some of its sections", async () => {
    fake.on_before_create(() => {
      if (!fake.issues.length) seed_tracked("comment", [COMMENT_ITEM]);
    });

    await run([COMMENT_ITEM, DATE_ITEM]);
    assert.equal(issue_at(1).state, "open");
    assert.deepEqual(decode_state(issue_at(1).body, ["comment", "your-activity"])?.rows.length, 2);
  });

  test("an issue filed in the older one-section form is still found, updated and rewritten in the new form", async () => {
    const issue = seed_tracked("your-activity", [DATE_ITEM]);
    issue.body = to_v1_body(issue.body);
    assert.ok(issue.body.startsWith("<!-- ttwrapped:schema-drift:v1 section=your-activity -->"));
    clock.now_ms += DAY;

    const outcome = await run([DATE_ITEM, FOLLOWER_ITEM]);
    assert.equal(outcome.response && "result" in outcome.response && outcome.response.result, "filed");
    assert.equal(fake.issues.length, 1);
    assert.ok(issue_at(0).body.startsWith("<!-- ttwrapped:schema-drift:v2 sections=your-activity -->"));
    const state_after = decode_state(issue_at(0).body, ["your-activity"]);
    assert.equal(state_after?.rows.length, 2);
    assert.equal(state_after?.first_seen, "2026-11-30");
  });

  test("a POST is never retried", async () => {
    fake.intercept((call) => (call.method === "POST" && call.path === `/repos/${REPO}/issues` ? json(502, {}) : null));
    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.http_status, 503);
    assert.equal(outcome.log.r, "gh_server_error");
    assert.equal(
      fake.calls.filter((call) => call.method === "POST" && call.path === `/repos/${REPO}/issues`).length,
      1,
    );
  });

  test("a 422 on create pauses creates for an hour", async () => {
    fake.intercept((call) => (call.method === "POST" && call.path === `/repos/${REPO}/issues` ? json(422, {}) : null));
    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.log.r, "gh_create_rejected");
    assert.equal(state.creates_paused_until_ms, clock.now_ms + HOUR);

    const calls_before = fake.calls.length;
    const busy = await run([DATE_ITEM]);
    assert.equal(busy.http_status, 429);
    assert.equal(fake.calls.length - calls_before, 0, "served from the cached list, no guard call");
  });

  test("a timeout is a 503 without retry", async () => {
    fake.intercept((call) => {
      if (call.method === "POST" && call.path === `/repos/${REPO}/issues`) {
        throw new DOMException("The operation timed out.", "TimeoutError");
      }
      return null;
    });
    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.log.r, "gh_timeout");
    assert.equal(outcome.http_status, 503);
  });

  test("a missing label is added once; if it still does not stick, creates pause", async () => {
    fake.settings.drop_labels_on_create = true;
    const added = await run([DATE_ITEM]);
    assert.equal(added.log.w, null);
    assert.deepEqual(issue_at(0).labels, [{ name: "schema-drift" }]);

    fake.settings.ignore_label_endpoint = true;
    const outcome = await run([COMMENT_ITEM]);
    assert.equal(outcome.response && "result" in outcome.response && outcome.response.result, "filed");
    assert.equal(outcome.log.w, "gh_label_missing");
    assert.equal(fake.calls.filter((call) => call.path.endsWith("/labels")).length, 2);
    assert.equal(state.creates_paused_until_ms, clock.now_ms + HOUR);
  });

  test("the per-request budget allows 1 create and 3 PATCHes, spaced at least 1 s apart; the rest is unfiled", async () => {
    const existing: Report_Item[] = [
      { kind: "missing_section", section: "Ads and data", received: "null" },
      { kind: "missing_section", section: "App Settings", received: "null" },
      { kind: "missing_section", section: "Comment", received: "null" },
      { kind: "missing_section", section: "Direct Message", received: "null" },
    ];
    for (const item of existing) seed_tracked(slug_of(item), [item]);
    const fresh: Report_Item[] = [
      { kind: "missing_section", section: "Post", received: "null" },
      { kind: "missing_section", section: "Profile", received: "null" },
    ];

    clock.now_ms += DAY;
    const outcome = await run([...existing, ...fresh]);
    assert.equal(outcome.response && "result" in outcome.response && outcome.response.result, "filed");

    const writes = fake.writes();
    assert.equal(writes.filter((call) => call.method === "PATCH").length, 3);
    assert.equal(writes.filter((call) => call.method === "POST").length, 1);
    assert.equal(outcome.response && "unfiled" in outcome.response && outcome.response.unfiled, 1);
    const created = fake.issues.at(-1);
    assert.equal(created?.title, "Schema drift: Post, Profile");
    assert.equal(decode_state(created?.body ?? "", ["post", "profile"])?.rows.length, 2);
    for (const [index, write] of writes.entries()) {
      const previous = writes[index - 1];
      if (!previous) continue;
      assert.ok(write.at_ms - previous.at_ms >= 1000, "writes are spaced");
    }
  });

  test("401 on a GET re-mints the token and retries once; tokens are cached", async () => {
    let rejected = false;
    fake.intercept((call) => {
      if (rejected || call.method !== "GET") return null;
      rejected = true;
      return json(401, { message: "Bad credentials" });
    });

    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.http_status, 200);
    assert.equal(fake.calls.filter((call) => call.path.includes("access_tokens")).length, 2);

    clock.now_ms += 20 * MINUTE;
    await run([DATE_ITEM]);
    assert.equal(fake.calls.filter((call) => call.path.includes("access_tokens")).length, 2);
  });

  test("401 on a write is not retried", async () => {
    fake.intercept((call) => (call.method === "POST" && call.path === `/repos/${REPO}/issues` ? json(401, {}) : null));
    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.log.r, "gh_unauthorized");
    assert.equal(
      fake.calls.filter((call) => call.method === "POST" && call.path === `/repos/${REPO}/issues`).length,
      1,
    );
    assert.equal(state.token, null);
  });

  test("more than one page of tracked issues fails closed", async () => {
    fake.settings.next_page = true;
    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.log.r, "gh_too_many_tracked");
    assert.equal(fake.writes().length, 0);
  });

  test("only bot-authored issues with the marker are tracked", async () => {
    seed_tracked("your-activity", [DATE_ITEM], { user: { login: "impostor" } });
    fake.add_issue({ body: "no marker here" });

    const outcome = await run([DATE_ITEM]);
    assert.deepEqual(outcome.response, {
      result: "filed",
      unfiled: 0,
      issues: [{ section: "your-activity", sections: ["your-activity"], url: `https://github.com/${REPO}/issues/3` }],
    });
    assert.equal(issue_at(2).user.login, BOT_LOGIN);
  });

  test("an undecodable state is rebuilt on the same issue", async () => {
    const issue = seed_tracked("your-activity", [DATE_ITEM]);
    issue.body = issue.body.replace(/ttwrapped-drift-state:v1 \S+/, "ttwrapped-drift-state:v1 bm90IGpzb24=");

    const outcome = await run([DATE_ITEM]);
    assert.equal(outcome.response && "result" in outcome.response && outcome.response.result, "filed");
    assert.equal(fake.issues.length, 1);
    assert.equal(decode_state(issue_at(0).body, ["your-activity"])?.rows.length, 1);
  });

  test("a tripped create guard is checked once per request, not once per section", async () => {
    for (let index = 0; index < 4; index++) {
      fake.add_issue({ body: "x", labels: [], created_at: new Date(clock.now_ms - 2 * HOUR).toISOString() });
    }
    const one_per_slug: Report_Item[] = [
      ...SECTION_NAMES.slice(0, 5).map((section): Report_Item => ({
        kind: "missing_section",
        section,
        received: "null",
      })),
      ...SECTION_NAMES.slice(5).map((section): Report_Item => ({ kind: "unknown_key", section, path: [], count: 1 })),
      { kind: "unknown_section", count: 1 },
    ];

    const outcome = await run(one_per_slug);
    assert.equal(outcome.http_status, 429);
    assert.equal(fake.calls.filter((call) => call.path.includes("direction=desc")).length, 1);
    assert.equal(fake.calls.length, 3, "token, tracked list, one guard call");
  });

  test("the create cap counts this instance's own creates when the guard listing lags", async () => {
    fake.intercept((call) => (call.path.includes("direction=desc") ? json(200, []) : null));
    const sections = SECTION_NAMES.slice(0, 5);
    const outcomes = [];
    for (const section of sections) {
      outcomes.push(await run([{ kind: "missing_section", section, received: "null" }]));
      clock.now_ms += MINUTE;
    }
    assert.deepEqual(
      outcomes.map((outcome) => outcome.http_status),
      [200, 200, 200, 200, 429],
    );
    assert.equal(fake.issues.length, 4);
  });

  test("the cooldown holds when a refreshed listing lags behind this instance's PATCH", async () => {
    const issue = seed_tracked("comment", [COMMENT_ITEM]);
    const stale_copy = structuredClone(issue);
    await run([COMMENT_ITEM]);
    assert.equal(fake.writes().length, 1);

    fake.intercept((call) => (call.path.includes("labels=schema-drift") ? json(200, [stale_copy]) : null));
    clock.now_ms += MINUTE;
    const outcome = await run([{ kind: "missing_section", section: "Comment", received: "null" }]);
    assert.equal(outcome.response && "result" in outcome.response && outcome.response.result, "already_known");
    assert.equal(fake.writes().length, 1);
  });

  test("an open issue with no room for a new row is not patched for it on the same day", async () => {
    const items = your_activity_leaf_items().slice(0, MAX_ROWS);
    let full = merge_state(null, ["your-activity"], [], "2026-12-02", "abc1234");
    for (let start = 0; start < MAX_ROWS; start += MAX_NEW_ROWS_PER_WRITE) {
      full = merge_state(
        full,
        ["your-activity"],
        items.slice(start, start + MAX_NEW_ROWS_PER_WRITE),
        "2026-12-02",
        "abc1234",
      );
    }
    full = merge_state(full, ["your-activity"], items, "2026-12-03", "abc1234");
    assert.equal(full.rows.length, MAX_ROWS);
    fake.add_issue({ body: render_issue_body(full), updated_at: new Date(clock.now_ms - HOUR).toISOString() });

    const outcome = await run([
      {
        kind: "invalid_subsection",
        section: "Your Activity",
        path: ["Watch History", "VideoList", "[]", "Date"],
        received: "array",
      },
    ]);
    assert.equal(outcome.response && "result" in outcome.response && outcome.response.result, "already_known");
    assert.equal(fake.writes().length, 0);
  });

  test("a personal access token is used as-is when no App is configured", async () => {
    const config = create_test_config({ auth: { kind: "token", token: "github_pat_0123456789abcdefghijklmn" } });
    const outcome = await run([DATE_ITEM], config);
    assert.equal(outcome.http_status, 200);
    assert.equal(fake.calls.filter((call) => call.path.includes("access_tokens")).length, 0);
    assert.equal(fake.calls[0]?.headers.authorization, "Bearer github_pat_0123456789abcdefghijklmn");
  });
});

describe("concurrent requests on one warm instance", () => {
  test("parallel reports for different sections stop at 4 creates", async () => {
    const outcomes = await Promise.all(
      SECTION_NAMES.slice(0, 10).map((section) => run([{ kind: "missing_section", section, received: "undefined" }])),
    );
    assert.equal(fake.issues.length, 4);
    assert.deepEqual(
      outcomes.map((outcome) => outcome.http_status),
      [200, 200, 200, 200, 429, 429, 429, 429, 429, 429],
    );
  });

  test("parallel reports for one section create one issue and no duplicates", async () => {
    const outcomes = await Promise.all(Array.from({ length: 8 }, () => run([COMMENT_ITEM])));
    assert.equal(fake.issues.length, 1);
    assert.equal(issue_at(0).state, "open");
    assert.deepEqual(
      outcomes.map((outcome) => outcome.response && "result" in outcome.response && outcome.response.result),
      ["filed", ...Array(7).fill("already_known")],
    );
  });

  test("parallel reports with new rows PATCH an open issue once per cooldown", async () => {
    seed_tracked("comment", [COMMENT_ITEM]);
    const variants = (["null", "array", "string", "number", "boolean"] as const).map((received): Report_Item => ({
      kind: "missing_section",
      section: "Comment",
      received,
    }));

    await Promise.all(variants.map((item) => run([item])));
    assert.equal(fake.writes().filter((call) => call.method === "PATCH").length, 1);
  });

  test("a request waits for the instance lock only until its own deadline", async () => {
    let open_gate = () => {};
    const gate = new Promise<void>((resolve) => {
      open_gate = resolve;
    });
    const gated_fetch: typeof fetch = async (input, init) => {
      await gate;
      return fake.fetch(input, init);
    };
    const first = process_report([DATE_ITEM], create_test_config(), {
      state,
      deps: { fetch: gated_fetch, now: clock.now, sleep: clock.sleep },
    });

    let now_calls = 0;
    const near_deadline = () => (now_calls++ === 0 ? clock.now_ms : clock.now_ms + 10_000 - 50);
    const second = await process_report([COMMENT_ITEM], create_test_config(), {
      state,
      deps: { fetch: fake.fetch, now: near_deadline, sleep: clock.sleep },
    });
    assert.equal(second.http_status, 503);
    assert.deepEqual([second.log.r, second.log.at], ["gh_deadline", "queue"]);
    assert.equal(fake.calls.length, 0);

    open_gate();
    assert.equal((await first).http_status, 200);
    assert.equal(fake.issues.length, 1);
  });
});

function issue_at(index: number): Fake_Issue {
  const issue = fake.issues[index];
  assert.ok(issue, `fake GitHub has an issue at index ${index}`);
  return issue;
}

function assert_never_reopened() {
  for (const call of fake.writes()) assert.notEqual((call.body as { state?: string } | null)?.state, "open");
  assert.ok(fake.issues.every((issue) => issue.state_reason !== "reopened"));
}

function close_issue(number: number, reason: "completed" | "not_planned", closed_at_ms: number) {
  const issue = fake.issues.find((candidate) => candidate.number === number)!;
  issue.state = "closed";
  issue.state_reason = reason;
  issue.closed_at = new Date(closed_at_ms).toISOString();
  issue.updated_at = new Date(clock.now_ms).toISOString();
}

function your_activity_leaf_items(): Report_Item[] {
  const leaf_paths = (node: z.ZodType, path: string[]): string[][] => {
    switch (node.def.type) {
      case "object":
        return Object.entries((node as z.ZodObject).shape).flatMap(([key, child]) =>
          leaf_paths(child as z.ZodType, [...path, key]),
        );
      case "array":
        return leaf_paths((node as z.ZodArray).element as z.ZodType, [...path, "[]"]);
      case "string":
      case "number":
        return [path];
      default:
        return [];
    }
  };
  return leaf_paths(TikTok_Data_Schema.shape["Your Activity"] as z.ZodType, []).flatMap((path) =>
    (["boolean", "null", "object"] as const).map((received): Report_Item => ({
      kind: "invalid_subsection",
      section: "Your Activity",
      path,
      received,
    })),
  );
}

/** An issue body in the form used before an issue could cover several sections. */
function to_v1_body(body: string): string {
  const encoded = /ttwrapped-drift-state:v2 (\S+) -->/.exec(body)?.[1];
  assert.ok(encoded);
  const state = JSON.parse(Buffer.from(encoded, "base64").toString("utf8")) as Drift_State;
  const rows = state.rows.map((row) => {
    const older: Record<string, unknown> = { ...row };
    delete older.section;
    return older;
  });
  const v1_state = { ...state, v: 1, section: state.sections[0], rows };
  delete (v1_state as Record<string, unknown>).sections;
  return [
    `<!-- ttwrapped:schema-drift:v1 section=${state.sections[0]} -->`,
    "Earlier text",
    `<!-- ttwrapped-drift-state:v1 ${Buffer.from(JSON.stringify(v1_state)).toString("base64")} -->`,
  ].join("\n");
}

function slug_of(item: Report_Item): string {
  return "section" in item ? item.section.toLowerCase().replace(/ /g, "-") : "export-layout";
}

function assert_valid_jwt(authorization: string | undefined) {
  assert.ok(authorization, "has an Authorization header");
  const jwt = authorization.replace(/^Bearer /, "");
  const [header, payload, signature] = jwt.split(".");
  assert.ok(header && payload && signature, "the JWT has a header, payload and signature");
  assert.deepEqual(JSON.parse(Buffer.from(header, "base64url").toString()), { alg: "RS256", typ: "JWT" });
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  assert.equal(claims.iss, "Iv1.testclient");
  assert.equal(claims.exp - claims.iat, 600);
  assert.equal(claims.iat, Math.floor(clock.now_ms / 1000) - 60);
  const is_valid = verify(
    "sha256",
    Buffer.from(`${header}.${payload}`),
    get_test_key().public_pem,
    Buffer.from(signature, "base64url"),
  );
  assert.ok(is_valid);
}
