import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { Block_List_Item } from "@/types/App_Data_Schema";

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

export const block_list_csv_columns: Csv_Column<Block_List_Item>[] = [
  { header: "Username", value: (row) => row.UserName },
  { header: "Blocked", date: (row) => row.Date },
];
