import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import { Off_TikTok_Activity_DataList } from "@/types/TikTok_Data_Schema";

export const activity_table_columns: Data_Table_Column<Off_TikTok_Activity_DataList>[] = [
  {
    id: "event",
    header: "Event Type",
    cell: (row) => (
      <span className="rounded bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
        {row.Event}
      </span>
    ),
  },
  {
    id: "source",
    header: "Source",
    cell: (row) => <span className="text-sm text-gray-600 dark:text-gray-400">{row.Source}</span>,
  },
  {
    id: "time",
    header: "Time",
    cell: (row) => <Date_Cell date={row.TimeStamp} />,
    sort_value: (row) => date_sort_value(row.TimeStamp),
  },
];
