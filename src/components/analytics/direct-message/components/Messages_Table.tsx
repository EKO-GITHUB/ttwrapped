"use client";

import { MessageCircle } from "lucide-react";
import { useMemo, useState } from "react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import Filter_Bar, { Filter_Select } from "@/components/analytics/shared/Filter_Bar";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { format_count } from "@/lib/format";
import { Flat_Message, messages_table_columns } from "./Messages_Table_Columns";

export default function Messages_Table({ messages }: { messages: Flat_Message[] }) {
  const [selected_conversation, set_selected_conversation] = useState<string>("all");

  const unique_conversations = useMemo(() => {
    const conversations = new Set(messages.map((m) => m.conversation_with).filter((name) => name !== ""));
    return Array.from(conversations).sort();
  }, [messages]);

  const filtered_messages = useMemo(() => {
    if (selected_conversation === "all") return messages;
    return messages.filter((m) => m.conversation_with === selected_conversation);
  }, [messages, selected_conversation]);

  const is_filtered = selected_conversation !== "all";

  return (
    <Subsection
      icon={MessageCircle}
      title="Messages"
      count={messages.length}
    >
      <Filter_Bar
        has_active_filters={is_filtered}
        on_clear_filters={() => set_selected_conversation("all")}
      >
        <Filter_Select
          label="Conversation"
          value={selected_conversation}
          on_change={set_selected_conversation}
          options={unique_conversations}
          all_label="All conversations"
        />
      </Filter_Bar>

      <Data_Table
        columns={messages_table_columns}
        rows={filtered_messages}
        caption="Messages"
        initial_sort={{ id: "date", direction: "desc" }}
        summary={is_filtered ? `(filtered from ${format_count(messages.length)})` : undefined}
      />
    </Subsection>
  );
}
