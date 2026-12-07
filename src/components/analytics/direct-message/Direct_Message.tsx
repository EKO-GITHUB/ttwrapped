"use client";

import { CalendarDays, MessageCircle } from "lucide-react";
import { DIRECT_MESSAGE_SECTION, useDashboard_View } from "@/components/analytics/shared/Dashboard_View";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import DeferredRender from "@/components/custom/DeferredRender";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { type Conversation, get_conversations } from "@/lib/dashboard/conversations";
import { pluralize } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import Analytics_Section, { type Flat_Message } from "./components/Analytics_Section";
import Chat_List from "./components/Chat_List";
import Chat_View from "./components/Chat_View";

export default function Direct_Message() {
  const direct_message = useData_store((state) => (state.direct_message_is_valid ? state.direct_message : null));
  const profile = useData_store((state) => (state.profile_is_valid ? state.profile : null));

  if (!direct_message) {
    return (
      <Data_Section_Card
        value={DIRECT_MESSAGE_SECTION}
        title="Direct Messages"
        icon={<MessageCircle className="size-6" />}
        has_error
      >
        <Empty_State
          variant="parse_error"
          section="Direct Message"
        />
      </Data_Section_Card>
    );
  }

  const conversations = get_conversations(direct_message, profile);
  const message_count = conversations.reduce((sum, conversation) => sum + conversation.messages.length, 0);

  return (
    <Data_Section_Card
      value={DIRECT_MESSAGE_SECTION}
      title="Direct Messages"
      description="Your chats, person by person"
      icon={<MessageCircle className="size-6" />}
      badge={message_count > 0 ? pluralize(message_count, "message", "messages") : undefined}
    >
      {message_count > 0 ? (
        <Direct_Message_Content conversations={conversations} />
      ) : (
        <Empty_State
          variant="no_items"
          icon={MessageCircle}
          title="No messages found"
          description="You haven't sent or received any direct messages, or they were not included in your TikTok data export."
        />
      )}
    </Data_Section_Card>
  );
}

function Direct_Message_Content({ conversations }: { conversations: Conversation[] }) {
  const { open_chat } = useDashboard_View();
  const conversation = open_chat && conversations.find(({ name }) => name === open_chat.name);

  if (conversation) {
    return (
      <Chat_View
        key={open_chat.opened}
        conversation={conversation}
        target_index={open_chat.message_index}
      />
    );
  }

  return <All_Chats conversations={conversations} />;
}

function All_Chats({ conversations }: { conversations: Conversation[] }) {
  return (
    <Section_Body>
      <Chat_List conversations={conversations} />
      <DeferredRender>
        <Message_Statistics conversations={conversations} />
      </DeferredRender>
    </Section_Body>
  );
}

function Message_Statistics({ conversations }: { conversations: Conversation[] }) {
  const messages = flatten_messages(conversations);

  return (
    <>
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
    </>
  );
}

function flatten_messages(conversations: Conversation[]): Flat_Message[] {
  return conversations.flatMap((conversation) =>
    conversation.messages.map((message) => ({
      date: message.time,
      content: message.content,
      conversation_with: conversation.name,
      is_sent: message.is_sent,
    })),
  );
}
