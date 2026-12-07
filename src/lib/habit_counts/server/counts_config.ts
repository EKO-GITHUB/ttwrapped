import "server-only";
import { SCALE_VERSION } from "@/lib/habit_counts/scales";
import { get_allowed_origins } from "@/lib/schema_report/server/report_config";

export type Counts_Config = {
  /** `dry_run` checks what was sent and saves nothing. */
  mode: "live" | "dry_run" | "off";
  path: string;
  allowed_origins: ReadonlySet<string>;
};

type Env = Record<string, string | undefined>;

/** Previews of the site can be tried with the same store, but count in a file of their own. */
export function get_counts_config(env: Env = process.env): Counts_Config {
  const is_production = env.VERCEL_ENV === "production";
  const has_store = Boolean(env.BLOB_STORE_ID?.trim() || env.BLOB_READ_WRITE_TOKEN?.trim());
  const is_deployed = is_production || env.VERCEL_ENV === "preview";
  const is_live = is_deployed && has_store && env.NEXT_PUBLIC_HABIT_COUNTS_ENABLED === "1";
  return {
    mode: is_live ? "live" : is_production ? "off" : "dry_run",
    path: get_counts_path(is_production),
    allowed_origins: get_allowed_origins(env, is_production),
  };
}

export function get_counts_path(is_production: boolean) {
  return `habit_counts/${is_production ? "production" : "preview"}_v${SCALE_VERSION}.json`;
}
