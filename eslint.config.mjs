import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Images from the export load straight from TikTok's CDN on purpose, so their URLs never reach Vercel's image
      // optimizer; the slide avatars are pre-sized WebP files.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", ".worktrees/**", ".claude/worktrees/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
