import { TooltipProvider } from "@radix-ui/react-tooltip";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { Tooltip, Tooltip_Content, Tooltip_Trigger } from "@/components/ui/tooltip";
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
        <TooltipProvider>
          <Tooltip delayDuration={200}>
            <Tooltip_Trigger asChild>
              <div className="max-w-lg cursor-help">
                <span className="text-sm text-foreground">{display_comment}</span>
              </div>
            </Tooltip_Trigger>
            <Tooltip_Content className="max-w-sm">
              <p className="whitespace-pre-wrap">{display_comment}</p>
            </Tooltip_Content>
          </Tooltip>
        </TooltipProvider>
      );
    },
  },
];
