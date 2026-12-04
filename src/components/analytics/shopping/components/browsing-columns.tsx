import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { Product_Browsing_History_Item } from "@/types/TikTok_Data_Schema";

export const browsing_history_columns: Data_Table_Column<Product_Browsing_History_Item>[] = [
  {
    id: "date",
    header: "Date & Time",
    cell: (row) => <Date_Cell date={row.browsing_date} />,
    sort_value: (row) => date_sort_value(row.browsing_date),
  },
  {
    id: "product",
    header: "Product",
    cell: (row) => (
      <span className="text-sm font-medium text-foreground">
        {row.product_name || <Empty_Value label="Unknown Product" />}
      </span>
    ),
  },
  {
    id: "shop",
    header: "Shop",
    cell: (row) =>
      row.shop_name ? (
        <span className="rounded bg-purple-100 px-2 py-1 text-xs font-medium text-purple-700">{row.shop_name}</span>
      ) : (
        <Empty_Value
          label="N/A"
          className="text-xs"
        />
      ),
  },
];
