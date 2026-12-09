"use client";

import { ChevronRight, Menu } from "lucide-react";
import { useTexts } from "@/i18n/Texts_Provider";
import { MENU_ICON, list_tiktok_taps } from "@/lib/tiktok_names";

/** The way through the TikTok app. A link can't lead there: on phones, TikTok sends its address to the video feed. */
export function TikTok_Path({ goal }: { goal: "request" | "file" }) {
  const { t } = useTexts();
  const taps = list_tiktok_taps(t, goal);

  return (
    <ol
      role="list"
      className="flex flex-wrap items-center gap-1"
    >
      {taps.map((tap, index) => (
        <li
          // Some languages have the same name for the page and the tab on it.
          key={index}
          className="inline-flex min-w-0 items-center gap-1"
        >
          <span className="inline-flex min-h-8 items-center rounded-md border border-border bg-muted px-2 py-1 text-sm font-medium text-foreground">
            {tap === MENU_ICON ? (
              <>
                <Menu
                  aria-hidden
                  className="size-4"
                />
                <span className="sr-only">{t("page.steps_open_menu")}</span>
              </>
            ) : (
              <bdi>{tap}</bdi>
            )}
          </span>
          {index < taps.length - 1 && (
            <ChevronRight
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100"
            />
          )}
        </li>
      ))}
    </ol>
  );
}
