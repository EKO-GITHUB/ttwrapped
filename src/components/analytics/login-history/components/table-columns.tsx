import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { Login_History_Item } from "@/types/TikTok_Data_Schema";

export const login_history_table_columns: Data_Table_Column<Login_History_Item>[] = [
  {
    id: "date",
    header: "Date & Time",
    cell: (row) => <Date_Cell date={row.Date} />,
    sort_value: (row) => date_sort_value(row.Date),
  },
  {
    id: "ip",
    header: "IP Address",
    cell: (row) => (
      <span className="text-sm text-foreground/80 tabular-nums">{row.IP || <Empty_Value label="N/A" />}</span>
    ),
  },
  {
    id: "device",
    header: "Device",
    cell: (row) => (
      <div className="flex flex-col">
        <span className="text-sm font-medium text-foreground">
          {row.DeviceModel || <Empty_Value label="Unknown" />}
        </span>
        <span className="text-xs text-muted-foreground">{row.DeviceSystem || "N/A"}</span>
      </div>
    ),
  },
  {
    id: "system",
    header: "System",
    cell: (row) =>
      row.DeviceSystem ? (
        <span className="rounded bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">
          {row.DeviceSystem}
        </span>
      ) : (
        <Empty_Value
          label="N/A"
          className="text-xs"
        />
      ),
  },
  {
    id: "network",
    header: "Network",
    cell: (row) =>
      row.NetworkType ? (
        <span className="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">{row.NetworkType}</span>
      ) : (
        <Empty_Value
          label="N/A"
          className="text-xs"
        />
      ),
  },
  {
    id: "carrier",
    header: "Carrier",
    cell: (row) => <span className="text-sm text-muted-foreground">{row.Carrier || <Empty_Value label="N/A" />}</span>,
  },
];
