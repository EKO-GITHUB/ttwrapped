import type { NextConfig } from "next";
import { get_feedback_config } from "./src/lib/feedback/config";
import { has_store } from "./src/lib/habit_counts/has_store";

const nextConfig: NextConfig = {
  env: {
    FEEDBACK_MODE: get_feedback_config(process.env).mode,
    SCHEMA_REPORT_BUILD_TIME: new Date().toISOString(),
    /** The browser can't see whether there is a store, and nobody should be asked to share without one. */
    HAS_HABIT_STORE: has_store(process.env) ? "1" : "",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
    ],
  },
  reactCompiler: true,
  experimental: {
    /** There is a root layout for English and one for the other languages, so a 404 page needs its own document. */
    globalNotFound: true,
  },
  /** Lets the browser keep the images the app shows, so it still has them without a connection (see preload_app.ts). */
  headers: async () =>
    ["/logo.svg", "/animals/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }],
    })),
};

export default nextConfig;
