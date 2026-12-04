import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import Text_Cell from "@/components/analytics/shared/Text_Cell";
import { Comment_Item } from "@/types/TikTok_Data_Schema";

export const comments_table_columns: Data_Table_Column<Comment_Item>[] = [
  {
    id: "date",
    header: "Date & Time",
    cell: (row) => <Date_Cell date={row.date} />,
    sort_value: (row) => date_sort_value(row.date),
  },
  {
    id: "comment",
    header: "Comment",
    cell: (row) => {
      const display_comment = row.comment && row.comment.trim() !== "" ? row.comment : null;

      if (!display_comment) {
        return (
          <Empty_Value
            label="No text"
            className="text-sm"
          />
        );
      }

      return (
        <Text_Cell
          text={display_comment}
          className="text-sm text-foreground"
        />
      );
    },
  },
];
