"use client";

import { ExternalLink } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { DOWNLOAD_PAGE, forget_file_request, get_file_request, subscribe_to_file_request } from "@/lib/file_request";
import { format_weekday_date } from "@/lib/format";
import { has_results, useData_store } from "@/stores/useData_store";

/** On the home page for somebody who comes back after asking TikTok for their file. */
export default function Request_Bar() {
  const requested_at = useSyncExternalStore(subscribe_to_file_request, get_file_request, () => null);
  const is_hidden = useData_store((state) => state.is_loading || has_results(state));

  if (requested_at === null || is_hidden) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
      <div className="grid gap-1">
        <p className="font-medium text-foreground">Is your TikTok file ready?</p>
        <p className="text-sm text-muted-foreground">
          You went to get it on {format_weekday_date(requested_at)}. Once you have it, choose it below.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          asChild
          className="h-11"
        >
          <a
            href={DOWNLOAD_PAGE}
            target="_blank"
            rel="noopener noreferrer"
          >
            Look on TikTok
            <ExternalLink aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
        <Button
          variant="outline"
          onClick={forget_file_request}
          className="h-11"
        >
          Stop asking
        </Button>
      </div>
    </div>
  );
}
