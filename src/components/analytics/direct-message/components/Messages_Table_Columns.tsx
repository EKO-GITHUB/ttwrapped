import { TooltipProvider } from "@radix-ui/react-tooltip";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import { Tooltip, Tooltip_Content, Tooltip_Trigger } from "@/components/ui/tooltip";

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
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-900 dark:text-gray-100">{conversation_with}</span>
          <span
            className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${
              is_sent
                ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
            }`}
          >
            {is_sent ? "Sent" : "Received"}
          </span>
        </div>
      );
    },
  },
  {
    id: "content",
    header: "Message",
    cell: (row) => {
      const content = row.content;
      const display_content = content?.trim() || null;

      if (!display_content) {
        return <span className="text-sm text-gray-400 italic">No text</span>;
      }

      const is_long = content.length > 100;
      const display_text = is_long ? content.substring(0, 100) + "..." : content;

      return (
        <TooltipProvider>
          <Tooltip delayDuration={200}>
            <Tooltip_Trigger asChild>
              <div className="max-w-lg cursor-help">
                <span className="text-sm text-gray-900 dark:text-gray-100">{display_text}</span>
              </div>
            </Tooltip_Trigger>
            <Tooltip_Content className="max-w-sm">
              <p className="whitespace-pre-wrap">{content}</p>
            </Tooltip_Content>
          </Tooltip>
        </TooltipProvider>
      );
    },
  },
  {
    id: "direction",
    header: "Direction",
    sort_value: (row) => (row.is_sent ? "sent" : "received"),
    cell: (row) => {
      const is_sent = row.is_sent;
      return (
        <div className="flex items-center gap-1">
          {is_sent ? (
            <ArrowUpRight className="h-4 w-4 text-blue-500 dark:text-blue-400" />
          ) : (
            <ArrowDownLeft className="h-4 w-4 text-green-500 dark:text-green-400" />
          )}
          <span className="text-xs text-gray-700 capitalize dark:text-gray-300">{is_sent ? "Sent" : "Received"}</span>
        </div>
      );
    },
  },
];
