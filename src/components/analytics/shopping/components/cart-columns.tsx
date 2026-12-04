import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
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
      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
        {row.ProductName || <span className="text-gray-400 italic">Unknown Product</span>}
      </span>
    ),
  },
  {
    id: "shop",
    header: "Shop",
    cell: (row) =>
      row.ShopName ? (
        <span className="rounded bg-purple-100 px-2 py-1 text-xs font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
          {row.ShopName}
        </span>
      ) : (
        <span className="text-xs text-gray-400 italic">N/A</span>
      ),
  },
  {
    id: "quantity",
    header: "Quantity",
    cell: (row) => (
      <span className="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
        {row.SkuCount}
      </span>
    ),
  },
];
