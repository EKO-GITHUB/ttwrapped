"use client";

import { Filter, MessageCircle } from "lucide-react";
import { useMemo, useState } from "react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="flex items-center gap-2 font-semibold text-foreground">
          <MessageCircle className="h-5 w-5" />
          Messages
          <span className="text-sm font-normal text-muted-foreground">
            ({filtered_messages.length}
            {selected_conversation !== "all" && ` of ${messages.length}`})
          </span>
        </h4>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select
            value={selected_conversation}
            onValueChange={set_selected_conversation}
          >
            <SelectTrigger
              aria-label="Filter by conversation"
              className="w-48"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Conversations</SelectItem>
              {unique_conversations.map((conversation) => (
                <SelectItem
                  key={conversation}
                  value={conversation}
                >
                  {conversation}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Data_Table
        columns={messages_table_columns}
        rows={filtered_messages}
        caption="Messages"
        initial_sort={{ id: "date", direction: "desc" }}
        summary={`(${filtered_messages.length}${selected_conversation !== "all" ? ` of ${messages.length}` : ""} total)`}
      />
    </div>
  );
}
