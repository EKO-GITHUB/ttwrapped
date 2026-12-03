"use client";

import Schema_Report_Dialog, { Report_Issue_Links } from "@/components/custom/Schema_Report_Dialog";
import { Button } from "@/components/ui/button";
import { build_report_details } from "@/lib/schema_report/build_report";
import { can_retry_report, get_outcome_message } from "@/lib/schema_report/send_report";
import { useData_store } from "@/stores/useData_store";
import { useRef, useState } from "react";

/**
 * "Report to developer", inside the schema drift notice. Rendered only when reporting is enabled for this build, not
 * in demo mode and when the report has at least one line. The status lives in the store, so both placements of the
 * notice share it and only one report can be sent per upload. Nothing opens or sends without a click.
 */
export default function Schema_Report_Button() {
  const schema_issues = useData_store((state) => state.schema_issues);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const status = useData_store((state) => state.schema_report_status);
  const result = useData_store((state) => state.schema_report_result);
  const [is_dialog_open, set_is_dialog_open] = useState(false);
  const status_ref = useRef<HTMLParagraphElement>(null);
  const open_button_ref = useRef<HTMLButtonElement>(null);

  const built = is_schema_report_enabled() && !is_demo_mode ? build_report_details(schema_issues) : null;
  if (!built || built.report.items.length === 0) return null;

  const can_open = status === "idle" || (status === "failed" && can_retry_report(result));
  const status_message = status === "sending" ? "Sending your report…" : result ? get_outcome_message(result) : "";

  const handle_open = () => set_is_dialog_open(true);

  // The dialog has no DialogTrigger, so Radix would restore focus to nothing: return it here instead.
  const handle_close_auto_focus = (event: Event) => {
    event.preventDefault();
    (open_button_ref.current ?? status_ref.current)?.focus();
  };

  return (
    <div className="grid gap-2 border-t border-amber-200 pt-3 text-amber-900 dark:border-amber-900/50 dark:text-amber-100">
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
            {status === "idle" ? "Report to developer" : "Review and try again"}
          </Button>
          {status === "idle" && (
            <span className="text-amber-800 dark:text-amber-200">
              Optional. You&apos;ll see exactly what&apos;s sent first.
            </span>
          )}
        </div>
      )}

      <Schema_Report_Dialog
        report={built.report}
        omitted_count={built.omitted_count}
        open={is_dialog_open}
        on_open_change={set_is_dialog_open}
        on_close_auto_focus={handle_close_auto_focus}
      />
    </div>
  );
}

function is_schema_report_enabled(): boolean {
  return process.env.NEXT_PUBLIC_SCHEMA_REPORT_ENABLED === "1" || process.env.NODE_ENV === "development";
}
