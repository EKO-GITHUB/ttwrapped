"use client";

import { Button } from "@/components/ui/button";
import { useTexts } from "@/i18n/Texts_Provider";
import { has_results, useData_store } from "@/stores/useData_store";

/** On the home page while an export is still loaded. */
export default function Resume_Bar() {
  const { t } = useTexts();
  const is_open = useData_store(has_results);
  const is_loading = useData_store((state) => state.is_loading);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const go_to_results = useData_store((state) => state.go_to_results);
  const reset = useData_store((state) => state.reset);

  if (!is_open || is_loading) return null;

  return (
    <div
      data-bar
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"
    >
      <p className="font-medium text-foreground">{is_demo_mode ? t("page.resume_demo") : t("page.resume_results")}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={go_to_results}
          className="h-11"
        >
          {is_demo_mode ? t("page.resume_demo_open") : t("page.resume_results_open")}
        </Button>
        <Button
          variant="outline"
          onClick={reset}
          className="h-11"
        >
          {is_demo_mode ? t("page.resume_demo_close") : t("page.resume_results_close")}
        </Button>
      </div>
    </div>
  );
}
