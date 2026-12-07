import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { date_column } from "@/components/analytics/shared/date_column";
import { Badge } from "@/components/ui/badge";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { Product_Browsing_History_Item } from "@/types/App_Data_Schema";

export const browsing_history_columns: Data_Table_Column<Product_Browsing_History_Item>[] = [
  date_column((row) => row.browsing_date),
  {
    id: "product",
    header: t("account.shop_table_product"),
    cell: (row) => (
      <span className="block max-w-prose min-w-32 text-sm font-medium wrap-anywhere text-foreground">
        {row.product_name ? <bdi>{row.product_name}</bdi> : <Empty_Value label={t("account.shop_unknown_product")} />}
      </span>
    ),
  },
  {
    id: "shop",
    header: t("account.shop_table_shop"),
    cell: (row) =>
      row.shop_name ? (
        <Badge
          variant="secondary"
          className="wrap-anywhere whitespace-normal"
        >
          <bdi>{row.shop_name}</bdi>
        </Badge>
      ) : (
        <Empty_Value
          label={t("account.shop_no_shop")}
          className="text-xs"
        />
      ),
  },
];

export const browsing_history_csv_columns: Csv_Column<Product_Browsing_History_Item>[] = [
  { header: t("account.shop_csv_viewed"), date: (row) => row.browsing_date },
  { header: t("account.shop_table_product"), value: (row) => row.product_name },
  { header: t("account.shop_table_shop"), value: (row) => row.shop_name },
];
