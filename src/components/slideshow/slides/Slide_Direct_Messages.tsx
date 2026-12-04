"use client";

import { MessageCircle } from "lucide-react";
import { Slide_Context, Slide_Entrance, Slide_Label, slide_type } from "@/components/slideshow/Slide_Text";
import { pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";
import { Direct_Message_Item } from "@/types/TikTok_Data_Schema";

const MEDALS = ["🥇", "🥈", "🥉"] as const;

export function Slide_Direct_Messages() {
  const direct_message = useData_store((state) => state.direct_message);
  if (!direct_message) return null;

  const top_friends = get_top_chatted_friends(direct_message["Direct Messages"].ChatHistory);

  if (top_friends.length === 0) {
    return (
      <>
        <Slide_Label>Your Top Friends</Slide_Label>
        <Slide_Entrance
          as="div"
          delay={0.25}
        >
          <MessageCircle
            aria-hidden="true"
            className="mb-4 size-20 opacity-60"
          />
        </Slide_Entrance>
        <Slide_Context>No direct messages found</Slide_Context>
      </>
    );
  }

  return (
    <>
      <Slide_Label>Your Top Friends</Slide_Label>
      <Slide_Context
        delay={0.2}
        className="mb-6"
      >
        Who you chatted most with
      </Slide_Context>

      <ol className="grid w-full max-w-sm gap-3">
        {top_friends.map((friend, index) => (
          <Slide_Entrance
            as="li"
            key={friend.name}
            delay={0.4 + index * 0.15}
            className="flex items-center gap-4 rounded-xl bg-slate-800/80 p-4 text-left"
          >
            <span
              aria-hidden="true"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-white/20 text-2xl"
            >
              {MEDALS[index]}
            </span>
            <span className="min-w-0 flex-1">
              <span
                title={friend.name}
                className={cn("line-clamp-2 font-semibold wrap-anywhere", slide_type.body)}
              >
                {friend.name}
              </span>
              <span className={cn("block tabular-nums", slide_type.body)}>
                {pluralize(friend.message_count, "message", "messages")}
              </span>
            </span>
          </Slide_Entrance>
        ))}
      </ol>
    </>
  );
}

function get_top_chatted_friends(chat_history: Record<string, Direct_Message_Item[]>) {
  const one_year_ago = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);

  const friends = Object.entries(chat_history).map(([name, messages]) => {
    const recent_messages = messages.filter((message) => {
      if (!message.Date) return false;
      const message_date = new Date(message.Date);
      return !isNaN(message_date.getTime()) && message_date >= one_year_ago;
    });

    return {
      name: name.replaceAll("Chat History with ", "").replaceAll(":", ""),
      message_count: recent_messages.length,
    };
  });

  return friends
    .filter((friend) => friend.message_count > 0)
    .sort((a, b) => b.message_count - a.message_count)
    .slice(0, 3);
}
