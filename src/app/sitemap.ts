import type { MetadataRoute } from "next";
import { LANGUAGE_CODES } from "@/i18n/languages";
import { PAGE_NAMES, list_translations } from "@/lib/page_metadata";
import { SITE_URL } from "@/lib/site_url";

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGE_NAMES.flatMap((page) => {
    const languages = list_translations(page, SITE_URL);
    return LANGUAGE_CODES.map((language) => ({
      url: languages[language]!,
      priority: page === "home" ? 1 : 0.8,
      alternates: { languages },
    }));
  });
}
