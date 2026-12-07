"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const status_message = is_sending ? "Sending your report…" : result ? get_outcome_message(result) : "";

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
          <DialogTitle>Send a format report?</DialogTitle>
          <DialogDescription className="text-base/7">
            Part of your export didn&apos;t match what TTWrapped expects, probably because TikTok changed its export
            format. You can send the report below to the developer, so TTWrapped can be updated.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 text-base/7 text-muted-foreground">
          <p>
            <strong className="text-foreground">What&apos;s sent:</strong> the lines below: TikTok&apos;s section and
            field names, data types such as text or number, whether TTWrapped could still show the part, and technical
            details such as TTWrapped&apos;s schema version. For fields or sections that are new to TTWrapped, we send
            their names, how many there are and the names and data types of the fields inside them. New names use only
            words from a{" "}
            <a
              href={WORD_LIST_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="underline underline-offset-4 hover:text-foreground"
            >
              fixed list of general terms
              <span className="sr-only"> (opens in a new tab)</span>
            </a>{" "}
            and from the names of fields TTWrapped already knows; any other word is sent as &quot;?&quot;. If a part
            TTWrapped knows turns up somewhere else, we send where (naming only places TTWrapped knows) and whether it
            still has the expected format.
          </p>
          <p>
            <strong className="text-foreground">Never sent:</strong> your messages, usernames, comments, dates, links,
            numbers, file name or any other content of your export. A line can show that your export contains a kind of
            data (for example, direct messages), but not what it contains.
          </p>
          <p>
            <strong className="text-foreground">Where it goes:</strong> it&apos;s added to a public issue at
            github.com/EKO-GITHUB/ttwrapped, where anyone can read it, and it stays there. It isn&apos;t linked to you,
            so we can&apos;t find or delete your report later.
          </p>
          <p>
            As with loading any page, our host Vercel receives your IP address and browser type, which its request logs
            keep only briefly. We don&apos;t store them or pass them to GitHub.
          </p>
        </div>

        <div className="grid gap-1.5">
          <ul
            aria-label="Report lines"
            className="grid gap-1 rounded-md bg-muted p-3 font-mono text-xs break-words whitespace-pre-wrap"
          >
            {report.items.map((item) => (
              <li key={get_envelope_key(item)}>
                {[render_row(item) + render_loss(item), ...render_shape_lines(item)].join("\n")}
              </li>
            ))}
          </ul>
          {omitted_count > 0 && <p className="text-sm text-muted-foreground">+{omitted_count} more not included</p>}
          <p className="text-sm text-muted-foreground">The server adds the app version and the date.</p>
        </div>

        <details className="text-sm">
          <summary className="w-fit cursor-pointer rounded-sm font-medium outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
            Exact data that will be sent
          </summary>
          <pre className="mt-2 max-h-64 overflow-auto rounded-md bg-muted p-3 font-mono text-xs">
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
                  Don&apos;t send
                </Button>
              </DialogClose>
              <Button
                variant="outline"
                disabled={is_sending}
                onClick={handle_send}
              >
                {is_retry ? "Try again" : "Send report"}
              </Button>
            </div>
          ) : (
            <DialogClose asChild>
              <Button variant="outline">Close</Button>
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
            GitHub issue: {get_issue_label(issue.sections)}
            <span className="sr-only"> (opens in a new tab)</span>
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
            Would create the issue <strong>{would.title}</strong> with this text:
          </p>
          <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 font-mono text-xs break-words whitespace-pre-wrap">
            {would.body}
          </pre>
        </div>
      ))}
    </div>
  );
}

/** "Profile", "Comment and Profile", "Ads and data, App Settings and 4 more". */
function get_issue_label(slugs: string[]): string {
  const names = slugs.map((slug, index) => section_from_slug(slug) ?? (index ? "export layout" : "Export layout"));
  const shown = names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} more`] : names;
  return shown.length > 1 ? `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}` : (shown[0] ?? "");
}
