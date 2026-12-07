"use client";

import { useSyncExternalStore } from "react";
import { useTexts } from "@/i18n/Texts_Provider";
import { LANGUAGES, Language, find_language } from "@/i18n/languages";
import { cn, page_container } from "@/lib/utils";
import { useLanguage_Link } from "./useLanguage_Link";

/** Offers the page in the visitor's own language, in that language. Nobody is sent there without asking. */
export default function Language_Bar({ invitations }: { invitations: Record<string, string> }) {
  const { language } = useTexts();
  const wanted = useSyncExternalStore(subscribe_to_languages, get_browser_language, () => null);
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

function get_browser_language(): Language | null {
  return find_language(navigator.languages);
}
