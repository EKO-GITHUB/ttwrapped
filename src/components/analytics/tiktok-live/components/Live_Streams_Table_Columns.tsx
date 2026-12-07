import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { format_count } from "@/lib/format";
import type { Live_Stream } from "@/types/App_Data_Schema";

export const live_streams_table_columns: Data_Table_Column<Live_Stream>[] = [
  {
    id: "watch_time",
    header: t("account.live_table_watched"),
    cell: (row) => <Date_Cell date={row.WatchTime} />,
    sort_value: (row) => date_sort_value(row.WatchTime),
  },
  {
    id: "comments",
    header: t("account.live_table_comments"),
    align: "end",
    sort_value: (row) => row.Comments.length,
    cell: (row) => <span className="text-sm text-foreground tabular-nums">{format_count(row.Comments.length)}</span>,
  },
];

export const live_streams_csv_columns: Csv_Column<Live_Stream>[] = [
  { header: t("account.live_table_watched"), date: (row) => row.WatchTime },
  { header: t("account.live_table_comments"), value: (row) => row.Comments.length },
  {
    header: t("account.live_csv_your_comments"),
    value: (row) =>
      row.Comments.map((comment) => comment.CommentContent)
        .filter(Boolean)
        .join("\n"),
  },
];
