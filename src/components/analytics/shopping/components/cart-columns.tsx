import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { Badge } from "@/components/ui/badge";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { format_count } from "@/lib/format";
import { Shopping_Cart_Item } from "@/types/App_Data_Schema";

export const shopping_cart_columns: Data_Table_Column<Shopping_Cart_Item>[] = [
  {
    id: "date",
    header: t("account.shop_table_added"),
    cell: (row) => <Date_Cell date={row.CreateTime} />,
    sort_value: (row) => date_sort_value(row.CreateTime),
  },
  {
    id: "product",
    header: t("account.shop_table_product"),
    cell: (row) => (
      <span className="block max-w-prose min-w-32 text-sm font-medium wrap-anywhere text-foreground">
        {row.ProductName ? <bdi>{row.ProductName}</bdi> : <Empty_Value label={t("account.shop_unknown_product")} />}
      </span>
    ),
  },
  {
    id: "shop",
    header: t("account.shop_table_shop"),
    cell: (row) =>
      row.ShopName ? (
        <Badge
          variant="secondary"
          className="wrap-anywhere whitespace-normal"
        >
          <bdi>{row.ShopName}</bdi>
        </Badge>
      ) : (
        <Empty_Value
          label={t("account.shop_no_shop")}
          className="text-xs"
        />
      ),
  },
  {
    id: "quantity",
    header: t("account.shop_table_quantity"),
    align: "end",
    fit: true,
    sort_value: (row) => row.SkuCount,
    cell: (row) => <span className="text-sm text-foreground tabular-nums">{format_count(row.SkuCount)}</span>,
  },
];

export const shopping_cart_csv_columns: Csv_Column<Shopping_Cart_Item>[] = [
  { header: t("account.shop_table_added"), date: (row) => row.CreateTime },
  { header: t("account.shop_table_product"), value: (row) => row.ProductName },
  { header: t("account.shop_table_shop"), value: (row) => row.ShopName },
  { header: t("account.shop_table_quantity"), value: (row) => row.SkuCount },
];
