import { TikTok_Sans } from "next/font/google";

export const tiktok_sans = TikTok_Sans({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-tiktok-sans",
  preload: false,
  adjustFontFallback: false,
  fallback: ["TikTok Sans Fallback"],
});
