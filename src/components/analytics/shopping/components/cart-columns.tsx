import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { Badge } from "@/components/ui/badge";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { format_count } from "@/lib/format";
import { Shopping_Cart_Item } from "@/types/App_Data_Schema";

export const shopping_cart_columns: Data_Table_Column<Shopping_Cart_Item>[] = [
  {
    id: "date",
    header: "Added",
    cell: (row) => <Date_Cell date={row.CreateTime} />,
    sort_value: (row) => date_sort_value(row.CreateTime),
  },
  {
    id: "product",
    header: "Product",
    cell: (row) => (
      <span className="block max-w-prose min-w-32 text-sm font-medium wrap-anywhere text-foreground">
        {row.ProductName || <Empty_Value label="Unknown product" />}
      </span>
    ),
  },
  {
    id: "shop",
    header: "Shop",
    cell: (row) =>
      row.ShopName ? (
        <Badge
          variant="secondary"
          className="wrap-anywhere whitespace-normal"
        >
          {row.ShopName}
        </Badge>
      ) : (
        <Empty_Value
          label="No shop"
          className="text-xs"
        />
      ),
  },
  {
    id: "quantity",
    header: "Quantity",
    align: "end",
    fit: true,
    sort_value: (row) => row.SkuCount,
    cell: (row) => <span className="text-sm text-foreground tabular-nums">{format_count(row.SkuCount)}</span>,
  },
];

export const shopping_cart_csv_columns: Csv_Column<Shopping_Cart_Item>[] = [
  { header: "Added", date: (row) => row.CreateTime },
  { header: "Product", value: (row) => row.ProductName },
  { header: "Shop", value: (row) => row.ShopName },
  { header: "Quantity", value: (row) => row.SkuCount },
];
