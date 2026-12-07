import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    SCHEMA_REPORT_BUILD_TIME: new Date().toISOString(),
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
  /** Lets the browser keep the images the app shows, so it still has them without a connection (see preload_app.ts). */
  headers: async () =>
    ["/logo.svg", "/user_profiles/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }],
    })),
};

export default nextConfig;
