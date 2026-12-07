import type { Demo_Year } from "@/demo_data_generator/generate_demo_year";
import { TikTok_Data } from "@/types/TikTok_Data_Schema";
import { format_timestamp } from "./format_timestamp";

export function generate_direct_message(demo_year: Demo_Year) {
  const chat_history: TikTok_Data["Direct Message"]["Direct Messages"]["ChatHistory"] = {};

  for (const chat of demo_year.chats) {
    chat_history[`Chat History with ${chat.name}:`] = chat.messages.map(({ time, from, content }) => ({
      Date: format_timestamp(time),
      From: from,
      Content: content,
    }));
  }

  const direct_message: TikTok_Data["Direct Message"] = {
    "Direct Messages": {
      ChatHistory: chat_history,
    },
  };

  return direct_message;
}
