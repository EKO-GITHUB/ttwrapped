"use client";

import { Info } from "lucide-react";
import type { ReactNode } from "react";
import Schema_Report_Button, { useOffered_Report } from "@/components/custom/Schema_Report_Button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { get_areas_with_loss } from "@/stores/schema_drift";
import type { Loaded_Format } from "@/stores/types";
import { useData_store } from "@/stores/useData_store";

type Schema_Drift_Notice_Props = {
  /** Also asks for a report when the export has something new that cost the visitor nothing. */
  asks_about_new_content?: boolean;
  className?: string;
};

export default function Schema_Drift_Notice({ asks_about_new_content = false, className }: Schema_Drift_Notice_Props) {
  const schema_issues = useData_store((state) => state.schema_issues);
  const export_format = useData_store((state) => state.export_format);
  const offered_report = useOffered_Report();
  const left_out = get_areas_with_loss(schema_issues, "all");
  const read_in_part = get_areas_with_loss(schema_issues, "some").filter((area) => !left_out.includes(area));

  if (left_out.length === 0 && read_in_part.length === 0) {
    if (!asks_about_new_content || !offered_report) return null;
    return (
      <Notice_Frame
        className={cn("border-border bg-card text-foreground", className)}
        icon_class_name="text-muted-foreground"
      >
        <p className="font-medium">TikTok changed something in its export</p>
        <p className="text-muted-foreground">
          Your Wrapped isn&apos;t affected, but parts of your export differ from the format TTWrapped knows. A format
          report helps it keep up with TikTok.
        </p>
        <Schema_Report_Button className="border-border" />
      </Notice_Frame>
    );
  }

  return (
    <Notice_Frame
      className={cn("border-warning/40 bg-warning-subtle text-warning-subtle-foreground", className)}
      icon_class_name="text-warning"
    >
      <p className="font-medium">
        {left_out.length > 0
          ? "Some parts of your export couldn't be read"
          : "Some parts of your export were only read in part"}
      </p>
      <p>{REASONS[export_format]} Everything else is shown as usual.</p>

      {left_out.length > 0 && (
        <Area_List
          label="Left out of your Wrapped, and missing, empty or zero on the dashboard:"
          areas={left_out}
        />
      )}
      {read_in_part.length > 0 && (
        <Area_List
          label="Read in part, so some entries or details are missing:"
          areas={read_in_part}
        />
      )}

      <Schema_Report_Button className="border-warning/40" />
    </Notice_Frame>
  );
}

const REASONS: Record<Loaded_Format, string> = {
  json: "This is probably because TikTok changed its export format.",
  txt: "TikTok's TXT files are harder to read than its JSON file. To see these parts too, request your data again in JSON format.",
  mixed:
    "Either TikTok changed its export format, or they are from a TXT file, which is harder to read than a JSON file.",
};

function Notice_Frame({
  className,
  icon_class_name,
  children,
}: {
  className: string;
  icon_class_name: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn("rounded-xl border p-4", className)}
    >
      <div className="flex gap-3">
        <Info
          aria-hidden
          className={cn("mt-0.5 h-5 w-5 shrink-0", icon_class_name)}
        />
        <div className="grid min-w-0 gap-2 text-sm">{children}</div>
      </div>
    </div>
  );
}

function Area_List({ label, areas }: { label: string; areas: string[] }) {
  return (
    <div className="grid gap-1.5">
      <p>{label}</p>
      <ul className="flex flex-wrap gap-1.5">
        {areas.map((area) => (
          <li key={area}>
            <Badge
              variant="outline"
              className="max-w-full border-warning/40 bg-card whitespace-normal text-warning-subtle-foreground"
            >
              {area}
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
