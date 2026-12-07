import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { format_count } from "@/lib/format";
import type { Live_Stream } from "@/types/App_Data_Schema";

export const live_streams_table_columns: Data_Table_Column<Live_Stream>[] = [
  {
    id: "watch_time",
    header: "Watched",
    cell: (row) => <Date_Cell date={row.WatchTime} />,
    sort_value: (row) => date_sort_value(row.WatchTime),
  },
  {
    id: "comments",
    header: "Comments",
    align: "end",
    sort_value: (row) => row.Comments.length,
    cell: (row) => <span className="text-sm text-foreground tabular-nums">{format_count(row.Comments.length)}</span>,
  },
];

export const live_streams_csv_columns: Csv_Column<Live_Stream>[] = [
  { header: "Watched", date: (row) => row.WatchTime },
  { header: "Comments", value: (row) => row.Comments.length },
  {
    header: "Your comments",
    value: (row) =>
      row.Comments.map((comment) => comment.CommentContent)
        .filter(Boolean)
        .join("\n"),
  },
];
