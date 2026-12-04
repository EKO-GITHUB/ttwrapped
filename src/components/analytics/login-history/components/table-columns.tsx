import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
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
      <span className="font-mono text-sm text-gray-700 dark:text-gray-300">
        {row.IP || <span className="text-gray-400 italic">N/A</span>}
      </span>
    ),
  },
  {
    id: "device",
    header: "Device",
    cell: (row) => (
      <div className="flex flex-col">
        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
          {row.DeviceModel || <span className="text-gray-400 italic">Unknown</span>}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {row.DeviceSystem || <span className="italic">N/A</span>}
        </span>
      </div>
    ),
  },
  {
    id: "system",
    header: "System",
    cell: (row) =>
      row.DeviceSystem ? (
        <span className="rounded bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
          {row.DeviceSystem}
        </span>
      ) : (
        <span className="text-xs text-gray-400 italic">N/A</span>
      ),
  },
  {
    id: "network",
    header: "Network",
    cell: (row) =>
      row.NetworkType ? (
        <span className="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
          {row.NetworkType}
        </span>
      ) : (
        <span className="text-xs text-gray-400 italic">N/A</span>
      ),
  },
  {
    id: "carrier",
    header: "Carrier",
    cell: (row) => (
      <span className="text-sm text-gray-600 dark:text-gray-400">
        {row.Carrier || <span className="text-gray-400 italic">N/A</span>}
      </span>
    ),
  },
];
