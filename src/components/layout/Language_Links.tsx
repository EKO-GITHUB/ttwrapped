"use client";

import { useTexts } from "@/i18n/Texts_Provider";
import { LANGUAGES, LANGUAGE_CODES } from "@/i18n/languages";
import { useLanguage_Link } from "./useLanguage_Link";

export default function Language_Links() {
  const { language: current, t } = useTexts();
  const get_link = useLanguage_Link();
  if (!get_link) return null;

  return (
    <nav
      aria-labelledby="languages"
      className="grid gap-1"
    >
      <h2
        id="languages"
        className="text-sm font-semibold"
      >
        {t("page.languages")}
      </h2>
      <ul className="flex flex-wrap gap-x-4 text-sm">
        {LANGUAGE_CODES.map((language) => (
          <li key={language}>
            <a
              href={get_link(language)}
              hrefLang={language}
              lang={language}
              aria-current={language === current ? "page" : undefined}
              className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground/80 aria-[current]:font-semibold aria-[current]:no-underline"
            >
              {LANGUAGES[language].name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
