import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/page_metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, priority: 1 },
    { url: `${SITE_URL}/terms`, priority: 0.8 },
    { url: `${SITE_URL}/usage`, priority: 0.8 },
  ];
}
