"use client";

import { Check, Copy } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { useTexts } from "@/i18n/Texts_Provider";
import { localize_path } from "@/i18n/languages";
import { is_in_app_browser } from "@/lib/is_in_app_browser";
import { SITE_URL } from "@/lib/site_url";
import { cn } from "@/lib/utils";
import { create_friend_hash } from "@/stores/story/friend_numbers";
import { useData_store } from "@/stores/useData_store";

const COPY_MESSAGES = { copied: "page.in_app_copied", failed: "page.in_app_copy_failed" } as const;

export function In_App_Browser_Hint({ className }: { className?: string }) {
  const { language, t } = useTexts();
  const friend = useData_store((state) => state.friend);
  const is_in_app = useSyncExternalStore(
    () => () => undefined,
    is_in_app_browser,
    () => false,
  );
  const [copy_result, set_copy_result] = useState<"copied" | "failed" | null>(null);
  if (!is_in_app) return null;

  const handle_copy = async () => {
    try {
      await navigator.clipboard.writeText(
        SITE_URL + localize_path(language, "/") + (friend ? create_friend_hash(friend) : ""),
      );
      set_copy_result("copied");
    } catch {
      set_copy_result("failed");
    }
  };

  return (
    <div
      data-bar
      className={cn(
        "grid justify-items-start gap-2 rounded-lg bg-warning-subtle p-3 text-sm text-warning-subtle-foreground",
        className,
      )}
    >
      <p>{t("page.in_app_hint")}</p>
      <Button
        variant="outline"
        onClick={() => void handle_copy()}
        className="h-11 text-foreground"
      >
        {copy_result === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
        {t("page.in_app_copy")}
      </Button>
      <p role="status">{copy_result && t(COPY_MESSAGES[copy_result])}</p>
    </div>
  );
}
