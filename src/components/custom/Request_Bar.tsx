"use client";

import { ExternalLink } from "lucide-react";
import { useSyncExternalStore } from "react";
import { TikTok_Path } from "@/components/custom/TikTok_Path";
import { Button } from "@/components/ui/button";
import { useTexts } from "@/i18n/Texts_Provider";
import { DOWNLOAD_PAGE, forget_file_request, get_file_request, subscribe_to_file_request } from "@/lib/file_request";
import { format_weekday_date } from "@/lib/format";
import { has_results, useData_store } from "@/stores/useData_store";

/** On the home page for somebody who comes back after asking TikTok for their file. */
export default function Request_Bar() {
  const { t } = useTexts();
  const requested_at = useSyncExternalStore(subscribe_to_file_request, get_file_request, () => null);
  const is_hidden = useData_store((state) => state.is_loading || has_results(state));

  if (requested_at === null || is_hidden) return null;

  return (
    <div
      data-bar
      data-requested
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"
    >
      <div className="grid gap-1">
        <p className="font-medium text-foreground">{t("page.request_bar_title")}</p>
        <p className="text-sm text-muted-foreground">
          {t("page.request_bar_text", { date: format_weekday_date(requested_at) })}
        </p>
      </div>
      <div className="hidden gap-2 pointer-coarse:grid">
        <p className="text-sm text-muted-foreground">{t("page.instructions_path")}</p>
        <TikTok_Path goal="file" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          asChild
          className="h-11 pointer-coarse:hidden"
        >
          <a
            href={DOWNLOAD_PAGE}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("page.request_bar_look")}
            <ExternalLink aria-hidden />
            <span className="sr-only">{t("page.opens_in_new_tab")}</span>
          </a>
        </Button>
        <Button
          variant="outline"
          onClick={forget_file_request}
          className="h-11"
        >
          {t("page.request_bar_stop")}
        </Button>
      </div>
    </div>
  );
}
