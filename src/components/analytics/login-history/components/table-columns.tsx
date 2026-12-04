import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { Badge } from "@/components/ui/badge";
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
    fit: true,
    cell: (row) => (
      <span className="font-mono text-sm text-foreground tabular-nums">{row.IP || <Empty_Value label="No IP" />}</span>
    ),
  },
  {
    id: "device",
    header: "Device",
    cell: (row) => (
      <div className="flex min-w-32 flex-col">
        <span className="text-sm font-medium wrap-anywhere text-foreground">
          {row.DeviceModel || <Empty_Value label="Unknown" />}
        </span>
        {row.DeviceSystem && <span className="text-xs text-muted-foreground">{row.DeviceSystem}</span>}
      </div>
    ),
  },
  {
    id: "system",
    header: "System",
    fit: true,
    cell: (row) =>
      row.DeviceSystem ? (
        <Badge variant="secondary">{row.DeviceSystem}</Badge>
      ) : (
        <Empty_Value
          label="Unknown"
          className="text-xs"
        />
      ),
  },
  {
    id: "network",
    header: "Network",
    fit: true,
    cell: (row) =>
      row.NetworkType ? (
        <Badge variant="secondary">{row.NetworkType}</Badge>
      ) : (
        <Empty_Value
          label="Unknown"
          className="text-xs"
        />
      ),
  },
  {
    id: "carrier",
    header: "Carrier",
    cell: (row) =>
      row.Carrier ? (
        <span className="text-sm wrap-anywhere text-muted-foreground">{row.Carrier}</span>
      ) : (
        <Empty_Value
          label="None"
          className="text-sm"
        />
      ),
  },
];
