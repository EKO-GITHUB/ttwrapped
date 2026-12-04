import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { TikTok_Sans } from "next/font/google";
import React from "react";
import Site_Nav from "@/components/layout/Site_Nav";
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
  title: "TTWrapped - Your TikTok Year in Review",
  description:
    "Analyze your TikTok data export with a Spotify Wrapped-style experience. View your watch time, activity stats, and personality profile - all processed privately in your browser.",

  openGraph: {
    title: "TTWrapped - Your TikTok Year in Review",
    description: "Analyze your TikTok data export with a Spotify Wrapped-style experience.",
    url: "https://ttwrapped.com",
    siteName: "TTWrapped",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "TTWrapped - TikTok Analytics",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "TTWrapped - Your TikTok Year in Review",
    description: "Analyze your TikTok data export with a Spotify Wrapped-style experience.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={tiktok_sans.variable}
    >
      <head>
        <meta
          property="og:logo"
          content="https://ttwrapped.com/logo.png"
        />
      </head>
      <body className="font-tiktok">
        <Site_Nav />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
