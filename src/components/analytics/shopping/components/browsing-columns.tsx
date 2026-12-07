import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { Badge } from "@/components/ui/badge";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { Product_Browsing_History_Item } from "@/types/App_Data_Schema";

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
      <span className="block max-w-prose min-w-32 text-sm font-medium wrap-anywhere text-foreground">
        {row.product_name || <Empty_Value label="Unknown product" />}
      </span>
    ),
  },
  {
    id: "shop",
    header: "Shop",
    cell: (row) =>
      row.shop_name ? (
        <Badge
          variant="secondary"
          className="wrap-anywhere whitespace-normal"
        >
          {row.shop_name}
        </Badge>
      ) : (
        <Empty_Value
          label="No shop"
          className="text-xs"
        />
      ),
  },
];

export const browsing_history_csv_columns: Csv_Column<Product_Browsing_History_Item>[] = [
  { header: "Viewed", date: (row) => row.browsing_date },
  { header: "Product", value: (row) => row.product_name },
  { header: "Shop", value: (row) => row.shop_name },
];
