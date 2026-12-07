import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { date_column } from "@/components/analytics/shared/date_column";
import { Badge } from "@/components/ui/badge";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { Login_History_Item } from "@/types/App_Data_Schema";

export const login_history_table_columns: Data_Table_Column<Login_History_Item>[] = [
  date_column((row) => row.Date),
  {
    id: "ip",
    header: t("account.logins_table_ip"),
    fit: true,
    cell: (row) =>
      row.IP ? (
        <bdi className="font-mono text-sm text-foreground tabular-nums">{row.IP}</bdi>
      ) : (
        <Empty_Value
          label={t("account.logins_no_ip")}
          className="text-sm"
        />
      ),
  },
  {
    id: "device",
    header: t("account.logins_table_device"),
    cell: (row) => (
      <div className="flex min-w-32 flex-col">
        <span className="text-sm font-medium wrap-anywhere text-foreground">
          {row.DeviceModel ? <bdi>{row.DeviceModel}</bdi> : <Empty_Value label={t("account.logins_unknown_device")} />}
        </span>
        {row.DeviceSystem && (
          <span className="text-xs text-muted-foreground">
            <bdi>{row.DeviceSystem}</bdi>
          </span>
        )}
      </div>
    ),
  },
  {
    id: "network",
    header: t("account.logins_table_network"),
    fit: true,
    cell: (row) =>
      row.NetworkType ? (
        <Badge variant="secondary">
          <bdi>{row.NetworkType}</bdi>
        </Badge>
      ) : (
        <Empty_Value
          label={t("account.logins_unknown_network")}
          className="text-xs"
        />
      ),
  },
  {
    id: "carrier",
    header: t("account.logins_table_carrier"),
    cell: (row) =>
      row.Carrier ? (
        <bdi className="text-sm wrap-anywhere text-muted-foreground">{row.Carrier}</bdi>
      ) : (
        <Empty_Value
          label={t("account.logins_no_carrier")}
          className="text-sm"
        />
      ),
  },
];

export const login_history_csv_columns: Csv_Column<Login_History_Item>[] = [
  { header: t("account.logins_csv_date"), date: (row) => row.Date },
  { header: t("account.logins_table_ip"), value: (row) => row.IP },
  { header: t("account.logins_table_device"), value: (row) => row.DeviceModel },
  { header: t("account.logins_csv_system"), value: (row) => row.DeviceSystem },
  { header: t("account.logins_table_network"), value: (row) => row.NetworkType },
  { header: t("account.logins_table_carrier"), value: (row) => row.Carrier },
];
