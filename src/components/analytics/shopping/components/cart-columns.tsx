import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { Shopping_Cart_Item } from "@/types/TikTok_Data_Schema";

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
      <span className="text-sm font-medium text-foreground">
        {row.ProductName || <Empty_Value label="Unknown Product" />}
      </span>
    ),
  },
  {
    id: "shop",
    header: "Shop",
    cell: (row) =>
      row.ShopName ? (
        <span className="rounded bg-purple-100 px-2 py-1 text-xs font-medium text-purple-700">{row.ShopName}</span>
      ) : (
        <Empty_Value
          label="N/A"
          className="text-xs"
        />
      ),
  },
  {
    id: "quantity",
    header: "Quantity",
    cell: (row) => (
      <span className="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">{row.SkuCount}</span>
    ),
  },
];
