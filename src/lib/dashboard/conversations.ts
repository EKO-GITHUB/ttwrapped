import { is_plausible_time } from "@/lib/export_date";
import { to_date } from "@/lib/format";
import type { Direct_Message, Profile } from "@/types/App_Data_Schema";

export type Chat_Message = {
  time: number;
  from: string;
  content: string;
  is_sent: boolean;
};

export type Conversation = {
  /** The other person's username. */
  name: string;
  /** Oldest first. */
  messages: Chat_Message[];
  sent: number;
  first_time: number;
  last_time: number;
};

type Chat_History = Direct_Message["Direct Messages"]["ChatHistory"];

const cache = new WeakMap<Chat_History, Conversation[]>();

/** The chats with at least one dated message, the one with the most messages first. Kept while the export is loaded. */
export function get_conversations(direct_message: Direct_Message, profile: Profile | null): Conversation[] {
  const chat_history = direct_message["Direct Messages"].ChatHistory;
  const cached = cache.get(chat_history);
  if (cached) return cached;

  const username = find_own_username(chat_history, profile);
  const conversations: Conversation[] = [];
  for (const [title, items] of Object.entries(chat_history)) {
    const name = get_partner_name(title);
    // Somebody who changed their username still has the old one on their older messages.
    const does_partner_write = items.some((item) => item.From === name);
    const messages: Chat_Message[] = [];
    for (const item of items) {
      const time = to_date(item.Date)?.getTime();
      if (time === undefined || !is_plausible_time(time)) continue;
      const is_sent = does_partner_write ? item.From !== name : item.From === username;
      messages.push({ time, from: item.From, content: item.Content, is_sent });
    }
    // Reversed first, because TikTok lists the newest message first and sorting keeps the order within one second.
    messages.reverse().sort((a, b) => a.time - b.time);

    const first = messages[0];
    const last = messages.at(-1);
    if (!first || !last) continue;
    conversations.push({
      name,
      messages,
      sent: messages.filter((message) => message.is_sent).length,
      first_time: first.time,
      last_time: last.time,
    });
  }
  conversations.sort((a, b) => b.messages.length - a.messages.length || b.last_time - a.last_time);

  cache.set(chat_history, conversations);
  return conversations;
}

/** "Chat History with sunny_sam:" → "sunny_sam". */
function get_partner_name(title: string) {
  return title.replace(/^Chat History with /, "").replace(/:$/, "");
}

/** Without a readable profile, the person who writes in the chats but is nobody's chat partner. */
function find_own_username(chat_history: Chat_History, profile: Profile | null) {
  const username = profile?.["Profile Info"].ProfileMap.userName;
  if (username) return username;

  const partners = new Set(Object.keys(chat_history).map(get_partner_name));
  for (const items of Object.values(chat_history)) {
    const own_message = items.find((item) => item.From && !partners.has(item.From));
    if (own_message) return own_message.From;
  }
  return null;
}
