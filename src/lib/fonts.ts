import { Londrina_Solid, TikTok_Sans } from "next/font/google";

export const tiktok_sans = TikTok_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-tiktok-sans",
  preload: false,
  adjustFontFallback: false,
  fallback: ["TikTok Sans Fallback"],
});

export const londrina = Londrina_Solid({
  weight: "900",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-londrina",
  preload: false,
});
