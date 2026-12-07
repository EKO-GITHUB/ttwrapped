import type { Metadata } from "next";
import React from "react";
import Footer from "@/components/layout/Footer";
import Site_Analytics from "@/components/layout/Site_Analytics";
import Site_Nav from "@/components/layout/Site_Nav";
import { londrina, tiktok_sans } from "@/lib/fonts";
import { HOME_DESCRIPTION, HOME_TITLE, SITE_URL } from "@/lib/page_metadata";
import { cn } from "@/lib/utils";
import "./globals.css";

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
      className={cn(tiktok_sans.variable, londrina.variable, "scheme-light")}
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
        <Site_Analytics />
      </body>
    </html>
  );
}
