"use client";

import { type ReactNode, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { get_language, t, t_rich } from "@/i18n/texts";
import { format_list } from "@/lib/format";
import { render_loss, render_row, render_shape_lines } from "@/lib/schema_report/render_rows";
import { WORD_LIST_URL, section_from_slug } from "@/lib/schema_report/report_constants";
import { type Report_Issue_Link, type Report_Request, get_envelope_key } from "@/lib/schema_report/report_wire_schema";
import { type Report_Outcome, can_retry_report, get_outcome_message } from "@/lib/schema_report/send_report";
import { cn } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";

type Schema_Report_Dialog_Props = {
  report: Report_Request;
  omitted_count: number;
  open: boolean;
  on_open_change: (open: boolean) => void;
  on_close_auto_focus?: (event: Event) => void;
};

/**
 * Consent dialog for the opt-in format report. Previews exactly the object that is POSTed (rows and raw JSON),
 * sends only on "Send report" and shows the server's answer. Closing it any other way sends nothing.
 */
export default function Schema_Report_Dialog({
  report,
  omitted_count,
  open,
  on_open_change,
  on_close_auto_focus,
}: Schema_Report_Dialog_Props) {
  const status = useData_store((state) => state.schema_report_status);
  const result = useData_store((state) => state.schema_report_result);
  const send_schema_report = useData_store((state) => state.send_schema_report);
  const content_ref = useRef<HTMLDivElement>(null);

  const is_sending = status === "sending";
  const is_retry = status === "failed" && can_retry_report(result);
  const can_send = status === "idle" || is_retry;
  const status_message = is_sending ? t("reports.status_sending") : result ? get_outcome_message(result) : "";

  const handle_open_change = (next_open: boolean) => {
    if (!next_open && is_sending) return;
    on_open_change(next_open);
  };

  const handle_open_auto_focus = (event: Event) => {
    event.preventDefault();
    content_ref.current?.focus();
  };

  const handle_send = () => {
    content_ref.current?.focus();
    void send_schema_report(report);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handle_open_change}
    >
      <DialogContent
        ref={content_ref}
        className="max-h-[90dvh] overflow-y-auto outline-none sm:max-w-xl"
        onOpenAutoFocus={handle_open_auto_focus}
        onCloseAutoFocus={on_close_auto_focus}
      >
        <DialogHeader>
          <DialogTitle>{t("reports.dialog_title")}</DialogTitle>
          <DialogDescription className="text-base/7">{t("reports.dialog_text")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 text-base/7 text-muted-foreground">
          <p>{t_rich("reports.dialog_sent", { strong: render_topic, link: render_word_list_link })}</p>
          <p>{t_rich("reports.dialog_never_sent", { strong: render_topic })}</p>
          <p>{t_rich("reports.dialog_where", { strong: render_topic })}</p>
          <p>{t("reports.dialog_host")}</p>
        </div>

        <div className="grid gap-1.5">
          {get_language() !== "en" && <p className="text-sm text-muted-foreground">{t("reports.dialog_in_english")}</p>}
          <ul
            aria-label={t("reports.dialog_lines_label")}
            className="grid gap-1 rounded-md bg-muted p-3 font-mono text-xs break-words whitespace-pre-wrap"
          >
            {report.items.map((item) => (
              <li
                key={get_envelope_key(item)}
                lang="en"
                dir="ltr"
              >
                {[render_row(item) + render_loss(item), ...render_shape_lines(item)].join("\n")}
              </li>
            ))}
          </ul>
          {omitted_count > 0 && (
            <p className="text-sm text-muted-foreground">{t("reports.dialog_more_lines", { count: omitted_count })}</p>
          )}
          <p className="text-sm text-muted-foreground">{t("reports.dialog_server_adds")}</p>
        </div>

        <details className="text-sm">
          <summary className="w-fit cursor-pointer rounded-sm font-medium outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
            {t("reports.dialog_exact_data")}
          </summary>
          <pre
            lang="en"
            dir="ltr"
            className="mt-2 max-h-64 overflow-auto rounded-md bg-muted p-3 font-mono text-xs"
          >
            {JSON.stringify(report, null, 2)}
          </pre>
        </details>

        <div className="grid gap-3">
          <p
            role="status"
            aria-live="polite"
            className={cn("text-base font-medium", !status_message && "sr-only")}
          >
            {status_message}
          </p>
          {result && !is_sending && <Outcome_Details outcome={result} />}

          {can_send || is_sending ? (
            <div className="grid grid-cols-2 gap-2">
              <DialogClose asChild>
                <Button
                  variant="outline"
                  disabled={is_sending}
                >
                  {t("reports.dialog_dont_send")}
                </Button>
              </DialogClose>
              <Button
                variant="outline"
                disabled={is_sending}
                onClick={handle_send}
              >
                {is_retry ? t("reports.dialog_send_again") : t("reports.dialog_send")}
              </Button>
            </div>
          ) : (
            <DialogClose asChild>
              <Button variant="outline">{t("reports.dialog_close")}</Button>
            </DialogClose>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Report_Issue_Links({ issues }: { issues: Report_Issue_Link[] }) {
  if (!issues.length) return null;

  return (
    <ul className="grid gap-1 text-sm">
      {issues.map((issue) => (
        <li key={issue.url}>
          <a
            href={issue.url}
            target="_blank"
            rel="noreferrer noopener"
            className="font-medium underline underline-offset-4"
          >
            {get_issue_label(issue.sections)}
            <span className="sr-only"> {t("page.opens_in_new_tab")}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Outcome_Details({ outcome }: { outcome: Report_Outcome }) {
  if (outcome.kind === "filed" || outcome.kind === "already_known")
    return <Report_Issue_Links issues={outcome.issues} />;
  if (outcome.kind !== "dry_run") return null;

  return (
    <div className="grid gap-3 text-sm">
      {outcome.would.map((would) => (
        <div
          key={would.section}
          className="grid gap-1.5"
        >
          <p>
            {t_rich("reports.dry_run_issue", {
              title: would.title,
              strong: (children) => <strong lang="en">{children}</strong>,
            })}
          </p>
          <pre
            lang="en"
            dir="ltr"
            className="max-h-64 overflow-auto rounded-md bg-muted p-3 font-mono text-xs break-words whitespace-pre-wrap"
          >
            {would.body}
          </pre>
        </div>
      ))}
    </div>
  );
}

function render_topic(children: ReactNode) {
  return <strong className="text-foreground">{children}</strong>;
}

function render_word_list_link(children: ReactNode) {
  return (
    <a
      href={WORD_LIST_URL}
      target="_blank"
      rel="noreferrer noopener"
      className="underline underline-offset-4 hover:text-foreground"
    >
      {children}
      <span className="sr-only"> {t("page.opens_in_new_tab")}</span>
    </a>
  );
}

/** "GitHub issue: Comment, Profile" or "GitHub issue: Ads and data, App Settings and 4 more". */
function get_issue_label(slugs: string[]): string {
  const names = slugs.map((slug) => section_from_slug(slug) ?? t("reports.issue_export_layout"));
  if (names.length <= 3) return t("reports.issue_link", { sections: format_list(names) });
  return t("reports.issue_link_more", { sections: format_list(names.slice(0, 2)), count: names.length - 2 });
}
