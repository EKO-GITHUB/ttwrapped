"use client";

import { useSyncExternalStore } from "react";
import { useTexts } from "@/i18n/Texts_Provider";
import { find_wanted_language } from "@/i18n/chosen_language";
import { LANGUAGES, Language } from "@/i18n/languages";
import { cn, page_container } from "@/lib/utils";
import { useLanguage_Link } from "./useLanguage_Link";

/** Offers the page in the visitor's own language, in that language: for links to the site that lead to another one. */
export default function Language_Bar({ invitations }: { invitations: Record<string, string> }) {
  const { language } = useTexts();
  const wanted = useSyncExternalStore(subscribe_to_languages, get_wanted_language, () => null);
  const get_link = useLanguage_Link();
  if (!wanted || wanted === language || !get_link) return null;

  return (
    <div className="border-b border-border bg-muted">
      <a
        href={get_link(wanted)}
        hrefLang={wanted}
        lang={wanted}
        dir={LANGUAGES[wanted].direction}
        className={cn(page_container, "flex min-h-11 items-center font-medium underline underline-offset-4")}
      >
        {invitations[wanted]}
      </a>
    </div>
  );
}

function subscribe_to_languages(on_change: () => void) {
  window.addEventListener("languagechange", on_change);
  return () => window.removeEventListener("languagechange", on_change);
}

function get_wanted_language(): Language | null {
  return find_wanted_language(document.cookie, navigator.languages);
}
