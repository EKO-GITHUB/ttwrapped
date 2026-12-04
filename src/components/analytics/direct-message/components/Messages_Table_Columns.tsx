import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import Text_Cell from "@/components/analytics/shared/Text_Cell";
import { Badge } from "@/components/ui/badge";

export type Flat_Message = {
  date: string;
  from: string;
  content: string;
  conversation_with: string;
  is_sent: boolean;
};

export const messages_table_columns: Data_Table_Column<Flat_Message>[] = [
  {
    id: "date",
    header: "Date & Time",
    cell: (row) => <Date_Cell date={row.date} />,
    sort_value: (row) => date_sort_value(row.date),
  },
  {
    id: "conversation_with",
    header: "Conversation With",
    cell: (row) => {
      const { conversation_with, is_sent } = row;
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium wrap-anywhere text-foreground">{conversation_with}</span>
          <Badge variant={is_sent ? "info" : "success"}>{is_sent ? "Sent" : "Received"}</Badge>
        </div>
      );
    },
  },
  {
    id: "content",
    header: "Message",
    cell: (row) => {
      const display_content = row.content?.trim() || null;

      if (!display_content) {
        return (
          <Empty_Value
            label="No text"
            className="text-sm"
          />
        );
      }

      return (
        <Text_Cell
          text={row.content}
          className="text-sm text-foreground"
        />
      );
    },
  },
  {
    id: "direction",
    header: "Direction",
    fit: true,
    sort_value: (row) => (row.is_sent ? "sent" : "received"),
    cell: (row) => {
      const is_sent = row.is_sent;
      return (
        <div className="flex items-center gap-1">
          {is_sent ? (
            <ArrowUpRight
              aria-hidden
              className="size-4 text-info"
            />
          ) : (
            <ArrowDownLeft
              aria-hidden
              className="size-4 text-success"
            />
          )}
          <span className="text-xs text-foreground/80">{is_sent ? "Sent" : "Received"}</span>
        </div>
      );
    },
  },
];
