import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { TikTok_Sans } from "next/font/google";
import React from "react";
import Footer from "@/components/layout/Footer";
import Site_Nav from "@/components/layout/Site_Nav";
import { HOME_DESCRIPTION, HOME_TITLE, SITE_URL } from "@/lib/page_metadata";
import { cn } from "@/lib/utils";
import "./globals.css";

const tiktok_sans = TikTok_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-tiktok-sans",
  preload: false,
  adjustFontFallback: false,
  fallback: ["TikTok Sans Fallback"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(tiktok_sans.variable, "scheme-light")}
    >
      <head>
        <meta
          property="og:logo"
          content={`${SITE_URL}/logo.png`}
        />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">
        <Site_Nav />
        {children}
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
