"use client";

import { X } from "lucide-react";
import { useTexts } from "@/i18n/Texts_Provider";
import { remember_language } from "@/i18n/chosen_language";
import { LANGUAGES, LANGUAGE_CODES } from "@/i18n/languages";
import { useLanguage_Link } from "./useLanguage_Link";

/**
 * Opened by the button in `Site_Nav`. It is in the footer because browsers from before 2024 may not know `popover` and then
 * always show it where it is.
 */
export default function Language_Links() {
  const { language: current, t } = useTexts();
  const get_link = useLanguage_Link();
  if (!get_link) return null;

  return (
    <nav
      id="languages"
      popover="auto"
      aria-labelledby="languages-heading"
      className="m-auto max-h-[calc(100dvh-2rem)] w-full max-w-[min(42rem,calc(100%-2rem))] overflow-y-auto overscroll-contain rounded-lg bg-background text-foreground shadow-lg backdrop:bg-black/50"
    >
      <div className="sticky top-0 flex items-center justify-between bg-background py-2 ps-5 pe-2">
        <h2
          id="languages-heading"
          className="text-lg font-semibold"
        >
          {t("page.languages")}
        </h2>
        <button
          type="button"
          popoverTarget="languages"
          popoverTargetAction="hide"
          className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X
            aria-hidden
            className="size-4"
          />
          <span className="sr-only">{t("page.close")}</span>
        </button>
      </div>
      <p className="px-5 pb-2 text-sm text-muted-foreground">{t("page.languages_note")}</p>
      <ul className="grid grid-cols-2 px-2 pb-2 sm:grid-cols-4">
        {LANGUAGE_CODES.map((language) => (
          <li key={language}>
            <a
              href={get_link(language)}
              hrefLang={language}
              lang={language}
              aria-current={language === current ? "page" : undefined}
              onClick={() => remember_language(language)}
              className="flex min-h-11 items-center rounded-md px-3 hover:bg-accent aria-[current]:bg-accent aria-[current]:font-semibold"
            >
              {LANGUAGES[language].name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
