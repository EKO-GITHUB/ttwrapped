import "server-only";

export type Report_Mode = "live" | "dry_run" | "off";

export type Github_Auth =
  | { kind: "app"; client_id: string; private_key_pem: string; installation_id: string; repo_id: number }
  | { kind: "token"; token: string };

export type Github_Config = {
  auth: Github_Auth;
  repo: string;
  bot_login: string;
  build: string;
  build_time_ms: number;
};

export type Report_Config = {
  mode: Report_Mode;
  github: Github_Config | null;
  allowed_origins: ReadonlySet<string>;
  build: string;
};

type Env = Record<string, string | undefined>;

/** Where TTWrapped's code lives and where production files its issues. */
export const PRODUCTION_REPO = "EKO-GITHUB/ttwrapped";
const DEFAULT_PRODUCTION_ORIGIN = "https://ttwrapped.com";
const LOCAL_ORIGIN = "http://localhost:3000";
const DEV_BUILD = "dev";

/**
 * Reads the reporting mode from the environment.
 * - live: production with SCHEMA_REPORT_LIVE=1 and complete GitHub config, or a non-production deployment with the
 *   same but pointed at a repo other than the production one (sandbox interlock).
 * - dry_run: any other non-production environment, including `next dev` and a local `next start`. No network.
 * - off: production without complete config. Answers 503, never a fake success.
 * SCHEMA_REPORT_BUILD_TIME is inlined at build time by next.config.ts, hence the literal process.env read.
 */
export function get_report_config(
  env: Env = process.env,
  build_time: string | undefined = process.env.SCHEMA_REPORT_BUILD_TIME,
): Report_Config {
  const is_production = env.VERCEL_ENV === "production";
  const build = parse_build(env.VERCEL_GIT_COMMIT_SHA);
  const github = env.SCHEMA_REPORT_LIVE === "1" ? parse_github_config(env, build, build_time) : null;
  const allowed_origins = get_allowed_origins(env, is_production);

  if (is_production) {
    const mode = github && build !== DEV_BUILD ? "live" : "off";
    return { mode, github: mode === "live" ? github : null, allowed_origins, build };
  }

  const is_sandbox = github !== null && github.repo.toLowerCase() !== PRODUCTION_REPO.toLowerCase();
  return { mode: is_sandbox ? "live" : "dry_run", github: is_sandbox ? github : null, allowed_origins, build };
}

function parse_github_config(env: Env, build: string, build_time: string | undefined): Github_Config | null {
  const repo = env.SCHEMA_REPORT_GH_REPO?.trim() ?? "";
  const bot_login = env.SCHEMA_REPORT_GH_BOT_LOGIN?.trim() ?? "";
  const build_time_ms = build_time ? Date.parse(build_time) : NaN;
  const auth = parse_app_auth(env) ?? parse_token_auth(env);

  if (!auth || !Number.isFinite(build_time_ms)) return null;
  if (!/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(repo)) return null;
  if (!/^[A-Za-z0-9-]{1,39}(\[bot\])?$/.test(bot_login)) return null;

  return { auth, repo, bot_login, build, build_time_ms };
}

function parse_app_auth(env: Env): Github_Auth | null {
  const client_id = env.SCHEMA_REPORT_GH_APP_CLIENT_ID?.trim() ?? "";
  const installation_id = env.SCHEMA_REPORT_GH_INSTALLATION_ID?.trim() ?? "";
  const repo_id = env.SCHEMA_REPORT_GH_REPO_ID?.trim() ?? "";
  const private_key_pem = decode_private_key(env.SCHEMA_REPORT_GH_APP_PRIVATE_KEY);

  if (!/^[A-Za-z0-9.]{1,64}$/.test(client_id)) return null;
  if (!/^\d{1,20}$/.test(installation_id) || !/^\d{1,20}$/.test(repo_id)) return null;
  if (!private_key_pem) return null;

  return { kind: "app", client_id, private_key_pem, installation_id, repo_id: Number(repo_id) };
}

function parse_token_auth(env: Env): Github_Auth | null {
  const token = env.SCHEMA_REPORT_GH_TOKEN?.trim() ?? "";
  return /^[A-Za-z0-9_]{20,255}$/.test(token) ? { kind: "token", token } : null;
}

function decode_private_key(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const pem = trimmed.startsWith("-----BEGIN") ? trimmed : Buffer.from(trimmed, "base64").toString("utf8");
  return /^-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(pem.trim()) ? pem : null;
}

function parse_build(commit_sha: string | undefined): string {
  return commit_sha && /^[0-9a-f]{7,40}$/i.test(commit_sha) ? commit_sha.slice(0, 7).toLowerCase() : DEV_BUILD;
}

/** Also for the other route that accepts something from the site, `/api/habit-counts`. */
export function get_allowed_origins(env: Env, is_production: boolean): ReadonlySet<string> {
  const configured = env.SCHEMA_REPORT_ALLOWED_ORIGINS?.trim();
  const origins = configured
    ? configured
        .split(",")
        .map((origin) => origin.trim())
        .filter(is_origin)
    : [DEFAULT_PRODUCTION_ORIGIN];

  if (!is_production) {
    for (const host of [env.VERCEL_URL, env.VERCEL_BRANCH_URL]) {
      if (host && /^[A-Za-z0-9.-]+$/.test(host)) origins.push(`https://${host}`);
    }
    origins.push(LOCAL_ORIGIN);
  }
  return new Set(origins);
}

function is_origin(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && url.origin === value;
  } catch {
    return false;
  }
}
