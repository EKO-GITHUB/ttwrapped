import type { Metadata } from "next";

export const SITE_URL = "https://ttwrapped.com";
export const HOME_TITLE = "TTWrapped - Your TikTok Year in Review";
export const HOME_DESCRIPTION =
  "See your TikTok data export as an illustrated, Spotify Wrapped-style story with a scroll name made from your habits and a full dashboard, all processed privately in your browser.";

const OG_IMAGE = { url: "/og-image.png", width: 1200, height: 630, alt: "TTWrapped - TikTok Analytics" };

export function page_metadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "TTWrapped",
      type: "website",
      locale: "en_US",
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE.url],
    },
  };
}
