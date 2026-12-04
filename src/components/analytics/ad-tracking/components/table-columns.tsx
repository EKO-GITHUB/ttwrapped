import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import { Badge } from "@/components/ui/badge";
import { Off_TikTok_Activity_DataList } from "@/types/TikTok_Data_Schema";

export const activity_table_columns: Data_Table_Column<Off_TikTok_Activity_DataList>[] = [
  {
    id: "event",
    header: "Event Type",
    cell: (row) => (
      <Badge
        variant="secondary"
        className="wrap-anywhere whitespace-normal"
      >
        {row.Event}
      </Badge>
    ),
  },
  {
    id: "source",
    header: "Source",
    cell: (row) => <span className="text-sm wrap-anywhere text-muted-foreground">{row.Source}</span>,
  },
  {
    id: "time",
    header: "Time",
    cell: (row) => <Date_Cell date={row.TimeStamp} />,
    sort_value: (row) => date_sort_value(row.TimeStamp),
  },
];
