"use client";

import { CalendarDays, MessageCircle } from "lucide-react";
import { useMemo } from "react";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { pluralize } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import { Direct_Message as Direct_Message_Type, Profile } from "@/types/TikTok_Data_Schema";
import Analytics_Section from "./components/Analytics_Section";
import Empty_Direct_Message from "./components/Empty_Direct_Message";
import Messages_Table from "./components/Messages_Table";
import { Flat_Message } from "./components/Messages_Table_Columns";

export default function Direct_Message() {
  const direct_message_is_valid = useData_store((state) => state.direct_message_is_valid);
  const direct_message = useData_store((state) => state.direct_message);
  const profile = useData_store((state) => state.profile);
  const profile_is_valid = useData_store((state) => state.profile_is_valid);

  if (!direct_message_is_valid || !profile_is_valid || !direct_message) {
    return <Empty_Direct_Message section={direct_message_is_valid && direct_message ? "Profile" : "Direct Message"} />;
  }

  return (
    <Direct_Message_Content
      direct_message={direct_message}
      profile={profile}
    />
  );
}

function Direct_Message_Content({
  direct_message,
  profile,
}: {
  direct_message: Direct_Message_Type;
  profile: Profile | null;
}) {
  const messages = useMemo(() => {
    const user_username = infer_user_username(direct_message, profile);
    const flat_messages = flatten_messages(direct_message["Direct Messages"].ChatHistory, user_username);
    return flat_messages.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [direct_message, profile]);

  if (messages.length === 0) return <No_Messages />;

  return (
    <Data_Section_Card
      value="direct-message"
      title="Direct Messages"
      description="Your TikTok direct messaging activity and conversation insights"
      icon={<MessageCircle className="h-6 w-6" />}
      badge={pluralize(messages.length, "message", "messages")}
    >
      <Section_Body>
        <Analytics_Section messages={messages} />

        <Subsection
          icon={CalendarDays}
          title="Messages per day"
        >
          <Activity_Map
            data={messages}
            date_field="date"
            title="Messages per day"
            singular_label="message"
            plural_label="messages"
          />
        </Subsection>

        <Messages_Table messages={messages} />
      </Section_Body>
    </Data_Section_Card>
  );
}

function No_Messages() {
  return (
    <Data_Section_Card
      value="direct-message"
      title="Direct Messages"
      description="Your TikTok direct messaging activity and conversation insights"
      icon={<MessageCircle className="h-6 w-6" />}
    >
      <Empty_State
        variant="no_items"
        icon={MessageCircle}
        title="No messages found"
        description="You haven't sent or received any direct messages, or they were not included in your TikTok data export."
      />
    </Data_Section_Card>
  );
}

function infer_user_username(direct_message: Direct_Message_Type, profile: Profile | null): string {
  const profile_username = profile?.["Profile Info"]?.ProfileMap?.userName;
  if (profile_username) return profile_username;

  const chat_history = direct_message["Direct Messages"].ChatHistory;
  const conversation_partners = Object.keys(chat_history);
  const all_from_values = new Set<string>();

  Object.values(chat_history).forEach((messages) => {
    messages.forEach((msg) => all_from_values.add(msg.From));
  });

  const potential_users = Array.from(all_from_values).filter((from) => !conversation_partners.includes(from));

  return potential_users[0] || "Unknown";
}

function flatten_messages(
  chat_history: Direct_Message_Type["Direct Messages"]["ChatHistory"],
  user_username: string,
): Flat_Message[] {
  const messages: Flat_Message[] = [];

  Object.entries(chat_history).forEach(([conversation_with, message_list]) => {
    if (message_list.length === 0) return;

    message_list.forEach((msg) => {
      const date = new Date(msg.Date);
      if (isNaN(date.getTime()) || date.getFullYear() < 2010) return;

      messages.push({
        date: msg.Date,
        from: msg.From,
        content: msg.Content || "",
        conversation_with: conversation_with.replaceAll("Chat History with ", "").replaceAll(":", ""),
        is_sent: msg.From === user_username,
      });
    });
  });

  return messages;
}
