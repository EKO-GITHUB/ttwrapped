"use client";

import Schema_Report_Button from "@/components/custom/Schema_Report_Button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { get_affected_areas } from "@/stores/schema_drift";
import { useData_store } from "@/stores/useData_store";
import { Info } from "lucide-react";

export default function Schema_Drift_Notice({ className }: { className?: string }) {
  const schema_issues = useData_store((state) => state.schema_issues);
  const affected_areas = get_affected_areas(schema_issues);

  if (affected_areas.length === 0) return null;

  return (
    <div
      role="status"
      className={cn(
        "rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20",
        className,
      )}
    >
      <div className="flex gap-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />

        <div className="grid min-w-0 gap-2 text-sm">
          <p className="font-medium text-amber-900 dark:text-amber-100">
            Some parts of your export couldn&apos;t be read
          </p>
          <p className="text-amber-800 dark:text-amber-200">
            This is probably because TikTok changed its export format. These parts are left out of your Wrapped, and on
            the dashboard they may be missing or show as empty or zero. Everything else is shown as usual.
          </p>

          <ul className="flex flex-wrap gap-1.5">
            {affected_areas.map((area) => (
              <li key={area}>
                <Badge
                  variant="outline"
                  className="max-w-full border-amber-300 bg-white whitespace-normal text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                >
                  {area}
                </Badge>
              </li>
            ))}
          </ul>

          <Schema_Report_Button />
        </div>
      </div>
    </div>
  );
}
