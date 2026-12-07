"use client";

import { useRef, useState } from "react";
import Schema_Report_Dialog, { Report_Issue_Links } from "@/components/custom/Schema_Report_Dialog";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n/texts";
import { type Built_Report, build_report_details } from "@/lib/schema_report/build_report";
import { can_retry_report, get_outcome_message } from "@/lib/schema_report/send_report";
import { cn } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";

/**
 * "Report to developer", inside the schema drift notice. Rendered only when there is a report to offer
 * (`useOffered_Report`). The status lives in the store, so both placements of the notice share it and only one report can
 * be sent per upload. Nothing opens or sends without a click.
 */
export default function Schema_Report_Button({ className }: { className?: string }) {
  const offered = useOffered_Report();
  const status = useData_store((state) => state.schema_report_status);
  const result = useData_store((state) => state.schema_report_result);
  const [is_dialog_open, set_is_dialog_open] = useState(false);
  const status_ref = useRef<HTMLParagraphElement>(null);
  const open_button_ref = useRef<HTMLButtonElement>(null);

  if (!offered) return null;

  const can_open = status === "idle" || (status === "failed" && can_retry_report(result));
  const status_message = status === "sending" ? t("reports.status_sending") : result ? get_outcome_message(result) : "";

  const handle_open = () => set_is_dialog_open(true);

  // The dialog has no DialogTrigger, so Radix would restore focus to nothing: return it here instead.
  const handle_close_auto_focus = (event: Event) => {
    event.preventDefault();
    (open_button_ref.current ?? status_ref.current)?.focus();
  };

  return (
    <div className={cn("grid gap-2 border-t pt-3", className)}>
      {status_message && (
        <p
          ref={status_ref}
          tabIndex={-1}
          className="font-medium outline-none"
        >
          {status_message}
        </p>
      )}
      {(result?.kind === "filed" || result?.kind === "already_known") && <Report_Issue_Links issues={result.issues} />}

      {can_open && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Button
            ref={open_button_ref}
            variant="outline"
            size="sm"
            aria-haspopup="dialog"
            onClick={handle_open}
          >
            {status === "idle" ? t("reports.open_report") : t("reports.open_report_again")}
          </Button>
          {status === "idle" && <span>{t("reports.open_report_hint")}</span>}
        </div>
      )}

      <Schema_Report_Dialog
        report={offered.report}
        omitted_count={offered.omitted_count}
        open={is_dialog_open}
        on_open_change={set_is_dialog_open}
        on_close_auto_focus={handle_close_auto_focus}
      />
    </div>
  );
}

/**
 * The report this build offers to send about an upload, or null when there is none. Never about the demo, nor about a TXT
 * export: the schema describes the JSON export, so a difference says nothing about what TikTok changed.
 */
export function useOffered_Report(): Built_Report | null {
  const schema_issues = useData_store((state) => state.schema_issues);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const export_format = useData_store((state) => state.export_format);

  if (!is_schema_report_enabled() || is_demo_mode || export_format !== "json") return null;
  const built = build_report_details(schema_issues);
  return built.report.items.length ? built : null;
}

function is_schema_report_enabled(): boolean {
  return process.env.NEXT_PUBLIC_SCHEMA_REPORT_ENABLED === "1" || process.env.NODE_ENV === "development";
}
