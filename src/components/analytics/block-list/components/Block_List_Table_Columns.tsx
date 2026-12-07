import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { date_column } from "@/components/analytics/shared/date_column";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { Block_List_Item } from "@/types/App_Data_Schema";

export const block_list_table_columns: Data_Table_Column<Block_List_Item>[] = [
  {
    id: "username",
    header: t("account.blocks_table_username"),
    cell: (row) =>
      row.UserName ? (
        <bdi className="font-mono text-sm wrap-anywhere text-foreground">@{row.UserName}</bdi>
      ) : (
        <Empty_Value
          label={t("account.blocks_unknown_user")}
          className="text-sm"
        />
      ),
    sort_value: (row) => row.UserName,
  },
  date_column((row) => row.Date),
];

export const block_list_csv_columns: Csv_Column<Block_List_Item>[] = [
  { header: t("account.blocks_table_username"), value: (row) => row.UserName },
  { header: t("account.blocks_csv_date"), date: (row) => row.Date },
];
