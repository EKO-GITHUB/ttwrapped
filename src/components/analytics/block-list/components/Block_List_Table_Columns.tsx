import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import { Block_List_Item } from "@/types/TikTok_Data_Schema";

export const block_list_table_columns: Data_Table_Column<Block_List_Item>[] = [
  {
    id: "date",
    header: "Date & Time",
    cell: (row) => <Date_Cell date={row.Date} />,
    sort_value: (row) => date_sort_value(row.Date),
  },
  {
    id: "username",
    header: "Username",
    cell: (row) => (
      <div className="flex items-center gap-2">
        <span className="font-mono text-sm text-foreground">@{row.UserName || "Unknown"}</span>
        <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Blocked</span>
      </div>
    ),
  },
];
