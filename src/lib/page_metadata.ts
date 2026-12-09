import type { Metadata } from "next";
import { get_texts } from "@/i18n/get_texts";
import { LANGUAGES, LANGUAGE_CODES, Language, localize_path } from "@/i18n/languages";
import { SITE_URL } from "@/lib/site_url";

const PATHS = { home: "/", terms: "/terms", usage: "/usage", impressum: "/impressum" } as const;

export type Page_Name = keyof typeof PATHS;

export const PAGE_NAMES = Object.keys(PATHS) as Page_Name[];

export const SITE_METADATA: Metadata = { metadataBase: new URL(SITE_URL) };

export async function page_metadata(language: Language, page: Page_Name): Promise<Metadata> {
  const { t } = await get_texts(language);
  const title = t(`page.${page}_title`);
  const description = t(`page.${page}_description`);
  const image = { url: `/story_preview/${language}/link.jpg`, width: 1200, height: 630, alt: t("page.hero_title") };
  const url = localize_path(language, PATHS[page]);

  return {
    title,
    description,
    alternates: { canonical: url, languages: list_translations(page) },
    openGraph: {
      title,
      description,
      url,
      siteName: "TTWrapped",
      type: "website",
      locale: new Intl.Locale(LANGUAGES[language].locale).baseName.replace("-", "_"),
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/** The address of a page in every language, for search engines. "x-default" is for visitors of any other language. */
export function list_translations(page: Page_Name, site = ""): Record<string, string> {
  const addresses = LANGUAGE_CODES.map((language) => [language, `${site}${localize_path(language, PATHS[page])}`]);
  return { ...Object.fromEntries(addresses), "x-default": `${site}${PATHS[page]}` };
}
