"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Csv_File, save_csv } from "@/lib/dashboard/csv";

/** Saves a list as a CSV file, made in the browser. `get_rows` runs on click, so a long list costs nothing before. */
export default function Save_Csv_Button<Row>({
  file,
  list_name,
  get_rows,
}: {
  file: Csv_File<Row>;
  /** Names the list for screen readers ("Watch history"). */
  list_name: string;
  get_rows: () => Row[];
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => save_csv(get_rows(), file)}
      aria-label={`Save as CSV: ${list_name}`}
      className="pointer-coarse:h-11"
    >
      <Download aria-hidden />
      <span className="sm:hidden">CSV</span>
      <span className="hidden sm:inline">Save as CSV</span>
    </Button>
  );
}
