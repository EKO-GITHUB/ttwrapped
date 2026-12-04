import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import { Block_List_Item } from "@/types/TikTok_Data_Schema";

export const block_list_table_columns: Data_Table_Column<Block_List_Item>[] = [
  {
    id: "username",
    header: "Username",
    cell: (row) => (
      <span className="font-mono text-sm wrap-anywhere text-foreground">@{row.UserName || "Unknown"}</span>
    ),
    sort_value: (row) => row.UserName,
  },
  {
    id: "date",
    header: "Date & Time",
    cell: (row) => <Date_Cell date={row.Date} />,
    sort_value: (row) => date_sort_value(row.Date),
  },
];
