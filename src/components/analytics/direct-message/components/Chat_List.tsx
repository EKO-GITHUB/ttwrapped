import { Users } from "lucide-react";
import Activity_Table from "@/components/analytics/shared/Activity_Table";
import { useDashboard_View, useJump_Target } from "@/components/analytics/shared/Dashboard_View";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Text_Button from "@/components/analytics/shared/Text_Button";
import type { Conversation } from "@/lib/dashboard/conversations";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { format_count, format_date } from "@/lib/format";

/** Everybody somebody has messages with. A name opens the chat. */
export default function Chat_List({ conversations }: { conversations: Conversation[] }) {
  const { show_chat } = useDashboard_View();
  const heading_ref = useJump_Target<HTMLHeadingElement>("chats");

  const columns: Data_Table_Column<Conversation>[] = [
    {
      id: "name",
      header: "Name",
      class_name: "min-w-30",
      cell: (row) => (
        <Text_Button
          onClick={() => show_chat(row.name)}
          className="wrap-anywhere"
        >
          {row.name}
        </Text_Button>
      ),
      sort_value: (row) => row.name,
      search_value: (row) => row.name,
    },
    {
      id: "messages",
      header: "Messages",
      align: "end",
      cell: (row) => (
        <>
          <span className="block text-foreground">{format_count(row.messages.length)}</span>
          <span className="block text-xs">{format_count(row.sent)} from you</span>
        </>
      ),
      sort_value: (row) => row.messages.length,
    },
    {
      id: "last",
      header: "Last",
      align: "end",
      cell: (row) => format_date(row.last_time),
      sort_value: (row) => row.last_time,
    },
  ];

  return (
    <Activity_Table
      rows={conversations}
      columns={columns}
      title="Chats"
      icon={Users}
      heading_ref={heading_ref}
      search_hint="A name"
      initial_sort={{ id: "messages", direction: "desc" }}
      page_size={10}
      csv={{ file_name: "tiktok_chats", columns: CHAT_CSV_COLUMNS }}
    />
  );
}

const CHAT_CSV_COLUMNS: Csv_Column<Conversation>[] = [
  { header: "Chat with", value: (row) => row.name },
  { header: "Messages", value: (row) => row.messages.length },
  { header: "From you", value: (row) => row.sent },
  { header: "First", date: (row) => row.first_time },
  { header: "Last", date: (row) => row.last_time },
];
