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
      {
        protocol: "https",
        hostname: "*.tiktokcdn-eu.com",
      },
      {
        protocol: "https",
        hostname: "*.tiktokcdn.com",
      },
    ],
  },
  reactCompiler: true,
};

export default nextConfig;
