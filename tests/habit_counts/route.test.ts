import assert from "node:assert/strict";
import { afterEach, describe, mock, test } from "node:test";
import { POST } from "@/app/api/habit-counts/route";
import { get_counts_config } from "@/lib/habit_counts/server/counts_config";

const ORIGIN = "http://localhost:3000";
const SHARE = { v: 1, steps: { likes: 7, searches: 2 } };
const STORE = { BLOB_STORE_ID: "store_a", NEXT_PUBLIC_HABIT_COUNTS_ENABLED: "1" };

describe("/api/habit-counts", () => {
  afterEach(() => {
    mock.restoreAll();
    delete process.env.VERCEL_ENV;
  });

  test("outside production, checks what was sent and saves nothing", async () => {
    const log = mock.method(console, "info", () => {});
    assert.deepEqual(await send(SHARE), [200, "dry_run"]);
    assert.deepEqual(await send({ v: 1, steps: { likes: 99 } }), [422, "invalid"]);
    assert.deepEqual(await send(SHARE, { Origin: "https://example.com" }), [403, "forbidden"]);
    assert.deepEqual(await send(SHARE, { "Content-Type": "text/plain" }), [415, "unsupported_media_type"]);
    assert.deepEqual(await send({ ...SHARE, note: "a".repeat(2000) }), [413, "too_large"]);
    assert.deepEqual(
      log.mock.calls.map((call) => call.arguments),
      ["dry_run", "invalid", "bad_origin", "bad_content_type", "too_large"].map((r) => [
        "habit_counts",
        JSON.stringify({ mode: "dry_run", r }),
      ]),
    );
  });

  test("production without a store says so instead of pretending to count", async () => {
    mock.method(console, "info", () => {});
    process.env.VERCEL_ENV = "production";
    assert.deepEqual(await send(SHARE, { Origin: "https://ttwrapped.com" }), [503, "unavailable"]);
  });

  test("counts only on Vercel, with a store, once it is switched on", () => {
    const get_mode = (env: Record<string, string>) => get_counts_config(env).mode;
    assert.equal(get_mode({ ...STORE, VERCEL_ENV: "production" }), "live");
    assert.equal(get_mode({ VERCEL_ENV: "production", BLOB_STORE_ID: "store_a" }), "off");
    assert.equal(get_mode({ VERCEL_ENV: "production", NEXT_PUBLIC_HABIT_COUNTS_ENABLED: "1" }), "off");
    assert.equal(get_mode({ ...STORE, VERCEL_ENV: "development" }), "dry_run");
    assert.equal(get_mode(STORE), "dry_run");
  });

  test("a preview never counts into production's file", () => {
    const get_path = (VERCEL_ENV: string) => get_counts_config({ ...STORE, VERCEL_ENV }).path;
    assert.equal(get_counts_config({ ...STORE, VERCEL_ENV: "preview" }).mode, "live");
    assert.notEqual(get_path("preview"), get_path("production"));
  });
});

async function send(body: unknown, headers: Record<string, string> = {}) {
  const response = await POST(
    new Request(`${ORIGIN}/api/habit-counts`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN, ...headers },
      body: JSON.stringify(body),
    }),
  );
  const { result } = (await response.json()) as { result: string };
  return [response.status, result];
}
