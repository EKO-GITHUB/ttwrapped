import { get_report_config } from "@/lib/schema_report/server/report_config";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { get_test_key } from "./fake_github";

const BUILD_TIME = "2026-12-01T00:00:00.000Z";
const SHA = "ABCDEF0123456789abcdef0123456789abcdef01";

function app_env(overrides: Record<string, string | undefined> = {}): Record<string, string | undefined> {
  return {
    SCHEMA_REPORT_LIVE: "1",
    SCHEMA_REPORT_GH_APP_CLIENT_ID: "Iv23liABCDEF",
    SCHEMA_REPORT_GH_APP_PRIVATE_KEY: Buffer.from(get_test_key().private_pem).toString("base64"),
    SCHEMA_REPORT_GH_INSTALLATION_ID: "12345",
    SCHEMA_REPORT_GH_REPO: "EKO-GITHUB/ttwrapped",
    SCHEMA_REPORT_GH_REPO_ID: "987654",
    SCHEMA_REPORT_GH_BOT_LOGIN: "ttwrapped-schema-bot[bot]",
    ...overrides,
  };
}

describe("get_report_config", () => {
  test("local next dev / next start (no VERCEL_ENV) is dry-run", () => {
    const config = get_report_config({}, undefined);
    assert.equal(config.mode, "dry_run");
    assert.equal(config.github, null);
    assert.equal(config.build, "dev");
    assert.ok(config.allowed_origins.has("http://localhost:3000"));
    assert.ok(config.allowed_origins.has("https://ttwrapped.com"));
  });

  test("production without configuration is off", () => {
    assert.equal(get_report_config({ VERCEL_ENV: "production" }, BUILD_TIME).mode, "off");
  });

  test("production with complete App configuration is live", () => {
    const config = get_report_config(app_env({ VERCEL_ENV: "production", VERCEL_GIT_COMMIT_SHA: SHA }), BUILD_TIME);
    assert.equal(config.mode, "live");
    assert.equal(config.build, "abcdef0");
    assert.equal(config.github?.auth.kind, "app");
    assert.equal(config.github?.build_time_ms, Date.parse(BUILD_TIME));
    assert.ok(config.github?.auth.kind === "app" && config.github.auth.private_key_pem.startsWith("-----BEGIN"));
    assert.deepEqual([...config.allowed_origins], ["https://ttwrapped.com"]);
  });

  test("production stays off when any piece is missing", () => {
    const base = { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_SHA: SHA };
    const variants: Record<string, string | undefined>[] = [
      { SCHEMA_REPORT_LIVE: undefined },
      { SCHEMA_REPORT_LIVE: "true" },
      { SCHEMA_REPORT_GH_BOT_LOGIN: undefined },
      { SCHEMA_REPORT_GH_REPO_ID: "not-a-number" },
      { SCHEMA_REPORT_GH_APP_PRIVATE_KEY: Buffer.from("not a key").toString("base64") },
      { SCHEMA_REPORT_GH_REPO: "not a repo" },
      { VERCEL_GIT_COMMIT_SHA: undefined },
    ];
    for (const variant of variants) {
      assert.equal(
        get_report_config(app_env({ ...base, ...variant }), BUILD_TIME).mode,
        "off",
        JSON.stringify(variant),
      );
    }
    assert.equal(get_report_config(app_env(base), undefined).mode, "off");
  });

  test("the sandbox interlock keeps the production repo out of non-production live mode", () => {
    for (const repo of ["EKO-GITHUB/ttwrapped", "eko-github/TTWrapped"]) {
      const config = get_report_config(app_env({ VERCEL_ENV: "preview", SCHEMA_REPORT_GH_REPO: repo }), BUILD_TIME);
      assert.equal(config.mode, "dry_run", repo);
      assert.equal(config.github, null);
    }
    const sandbox = get_report_config(app_env({ SCHEMA_REPORT_GH_REPO: "EKO-GITHUB/ttwrapped-sandbox" }), BUILD_TIME);
    assert.equal(sandbox.mode, "live");
  });

  test("a fine-grained token works as a fallback, and a raw PEM is accepted", () => {
    const token = get_report_config(
      {
        SCHEMA_REPORT_LIVE: "1",
        SCHEMA_REPORT_GH_TOKEN: "github_pat_0123456789abcdefghijklmnop",
        SCHEMA_REPORT_GH_REPO: "someone/sandbox",
        SCHEMA_REPORT_GH_BOT_LOGIN: "someone",
      },
      BUILD_TIME,
    );
    assert.equal(token.mode, "live");
    assert.equal(token.github?.auth.kind, "token");

    const raw_pem = get_report_config(
      app_env({
        SCHEMA_REPORT_GH_REPO: "someone/sandbox",
        SCHEMA_REPORT_GH_APP_PRIVATE_KEY: get_test_key().private_pem,
      }),
      BUILD_TIME,
    );
    assert.equal(raw_pem.github?.auth.kind, "app");
  });

  test("allowed origins: configured list in production, deployment URLs and localhost elsewhere", () => {
    const production = get_report_config(
      {
        VERCEL_ENV: "production",
        SCHEMA_REPORT_ALLOWED_ORIGINS:
          "https://ttwrapped.com, https://www.ttwrapped.com,https://bad.example/path,not a url",
      },
      BUILD_TIME,
    );
    assert.deepEqual([...production.allowed_origins], ["https://ttwrapped.com", "https://www.ttwrapped.com"]);

    const preview = get_report_config(
      {
        VERCEL_ENV: "preview",
        VERCEL_URL: "ttwrapped-abc.vercel.app",
        VERCEL_BRANCH_URL: "ttwrapped-git-x.vercel.app",
      },
      BUILD_TIME,
    );
    assert.deepEqual(
      [...preview.allowed_origins],
      [
        "https://ttwrapped.com",
        "https://ttwrapped-abc.vercel.app",
        "https://ttwrapped-git-x.vercel.app",
        "http://localhost:3000",
      ],
    );
  });
});
