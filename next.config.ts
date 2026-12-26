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
    /**
     * Vercel charges for each request, and most visitors see one page: few large files instead of many small ones. The
     * whole app is loaded in advance anyway (see preload_app.ts).
     */
    turbopackChunking: {
      minChunkSize: 300_000,
      maxMergeChunkSize: 1_000_000,
      maxChunkCountPerGroup: 2,
      maxChunkSize: 0,
    },
  },
  /** Lets the browser keep these images, so a second visit doesn't ask for them and the logo is there without a connection. */
  headers: async () =>
    ["/logo.svg", "/story_preview/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }],
    })),
};

export default nextConfig;
