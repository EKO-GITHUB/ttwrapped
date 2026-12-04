import { useMemo } from "react";
import Stat_Grid, { Stat_List, Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import {
  format_count,
  format_date,
  format_decimal,
  format_month,
  format_period_of,
  format_relative,
  pluralize,
  to_date,
} from "@/lib/format";
import { Flat_Message } from "./Messages_Table_Columns";

export default function Analytics_Section({ messages }: { messages: Flat_Message[] }) {
  const analytics = useMemo(() => {
    const total_conversations = get_total_conversations(messages);
    const total_messages = messages.length;
    const messages_sent = messages.filter((m) => m.is_sent).length;
    const messages_received = total_messages - messages_sent;

    const messages_this_year = get_messages_this_year(messages);
    const messages_this_month = get_messages_this_month(messages);
    const most_recent = get_most_recent_message(messages);
    const messages_by_month = group_messages_by_month(messages);
    const most_active_month = get_most_active_month(messages_by_month);

    const most_active_conversation = get_most_active_conversation(messages);
    const avg_per_conversation = calculate_avg_per_conversation(messages);
    const sent_received_ratio = calculate_sent_received_ratio(messages);
    const peak_period = get_peak_messaging_period(messages);

    const avg_length = calculate_avg_message_length(messages);
    const longest = get_longest_message(messages);
    const emoji_stats = calculate_emoji_stats(messages);
    const mention_stats = calculate_mention_stats(messages);

    return {
      total_conversations,
      total_messages,
      messages_sent,
      messages_received,
      messages_this_year,
      messages_this_month,
      most_recent,
      most_active_month,
      most_active_conversation,
      avg_per_conversation,
      sent_received_ratio,
      peak_period,
      avg_length,
      longest,
      emoji_stats,
      mention_stats,
    };
  }, [messages]);

  return (
    <div className="grid gap-4">
      <Stat_Grid period={format_period_of(messages.map((message) => message.date))}>
        <Stat_Tile
          size="lg"
          label="Messages"
          value={analytics.total_messages}
          detail={`${format_count(analytics.messages_sent)} sent · ${format_count(analytics.messages_received)} received`}
        />
        <Stat_Tile
          size="lg"
          label="Conversations"
          value={analytics.total_conversations}
          detail={`${format_decimal(analytics.avg_per_conversation)} messages each on average`}
        />
        <Stat_Tile
          size="lg"
          label="This year"
          value={pluralize(analytics.messages_this_year, "message", "messages")}
          detail={`${format_count(analytics.messages_this_month)} this month`}
        />
        <Stat_Tile
          size="lg"
          label="Most recent"
          value={analytics.most_recent ? format_date(analytics.most_recent) : "None"}
          detail={analytics.most_recent ? format_relative(analytics.most_recent) : undefined}
        />
      </Stat_Grid>

      <Stat_List
        items={[
          {
            label: "Most active conversation",
            value: analytics.most_active_conversation.username,
            detail: pluralize(analytics.most_active_conversation.count, "message", "messages"),
          },
          {
            label: "Most active month",
            value: analytics.most_active_month.month,
            detail: pluralize(analytics.most_active_month.count, "message", "messages"),
          },
          { label: "Sent / received", value: analytics.sent_received_ratio.display },
          {
            label: "Busiest time of day",
            value: analytics.peak_period.period,
            detail: pluralize(analytics.peak_period.count, "message", "messages"),
          },
          { label: "Average length", value: `${format_decimal(analytics.avg_length)} characters` },
          { label: "Longest message", value: pluralize(analytics.longest.length, "character", "characters") },
          {
            label: "With emojis",
            value: `${analytics.emoji_stats.percentage}%`,
            detail: pluralize(analytics.emoji_stats.count, "message", "messages"),
          },
          {
            label: "With mentions",
            value: `${analytics.mention_stats.percentage}%`,
            detail: pluralize(analytics.mention_stats.count, "message", "messages"),
          },
        ]}
      />
    </div>
  );
}

function get_total_conversations(messages: Flat_Message[]) {
  const unique_conversations = new Set(messages.map((m) => m.conversation_with));
  return unique_conversations.size;
}

function get_messages_this_year(messages: Flat_Message[]) {
  const current_year = new Date().getFullYear();
  return messages.filter((m) => new Date(m.date).getFullYear() === current_year).length;
}

function get_messages_this_month(messages: Flat_Message[]) {
  const now = new Date();
  const current_year = now.getFullYear();
  const current_month = now.getMonth();
  return messages.filter((m) => {
    const date = new Date(m.date);
    return date.getFullYear() === current_year && date.getMonth() === current_month;
  }).length;
}

function get_most_recent_message(messages: Flat_Message[]) {
  let most_recent: Date | null = null;
  for (const message of messages) {
    const date = to_date(message.date);
    if (date && (!most_recent || date > most_recent)) most_recent = date;
  }
  return most_recent;
}

function group_messages_by_month(messages: Flat_Message[]) {
  const messages_by_month = new Map<string, number>();
  messages.forEach((m) => {
    const date = new Date(m.date);
    const month_key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    messages_by_month.set(month_key, (messages_by_month.get(month_key) || 0) + 1);
  });
  return messages_by_month;
}

function get_most_active_month(messages_by_month: Map<string, number>) {
  if (messages_by_month.size === 0) return { month: "None", count: 0 };

  let most_active = { month: "", count: 0 };
  messages_by_month.forEach((count, month_key) => {
    if (count > most_active.count) {
      most_active = { month: month_key, count };
    }
  });

  const [year = "", month = ""] = most_active.month.split("-");
  return { month: format_month(new Date(parseInt(year), parseInt(month) - 1)), count: most_active.count };
}

function get_most_active_conversation(messages: Flat_Message[]) {
  if (messages.length === 0) return { username: "None", count: 0 };

  const conversation_counts = new Map<string, number>();
  messages.forEach((m) => {
    const partner = m.conversation_with;
    conversation_counts.set(partner, (conversation_counts.get(partner) || 0) + 1);
  });

  let most_active = { username: "", count: 0 };
  conversation_counts.forEach((count, username) => {
    if (count > most_active.count) {
      most_active = { username, count };
    }
  });

  return most_active;
}

function calculate_avg_per_conversation(messages: Flat_Message[]) {
  const total_conversations = get_total_conversations(messages);
  if (total_conversations === 0) return 0;
  return messages.length / total_conversations;
}

function calculate_sent_received_ratio(messages: Flat_Message[]) {
  if (messages.length === 0) return { sent: 0, received: 0, display: "None" };

  const sent_count = messages.filter((m) => m.is_sent).length;
  const received_count = messages.length - sent_count;

  const sent_pct = Math.round((sent_count / messages.length) * 100);
  const received_pct = 100 - sent_pct;

  return {
    sent: sent_count,
    received: received_count,
    display: `${sent_pct}% / ${received_pct}%`,
  };
}

function get_peak_messaging_period(messages: Flat_Message[]) {
  if (messages.length === 0) return { period: "None", count: 0 };

  const hours_map = new Map<number, number>();

  messages.forEach((m) => {
    const date = new Date(m.date);
    const hour = date.getHours();
    hours_map.set(hour, (hours_map.get(hour) || 0) + 1);
  });

  let max_count = 0;
  let peak_start = 0;

  for (let h = 0; h < 24; h++) {
    const window_count = (hours_map.get(h) || 0) + (hours_map.get((h + 1) % 24) || 0);
    if (window_count > max_count) {
      max_count = window_count;
      peak_start = h;
    }
  }

  const format_hour = (h: number) => {
    const period = h >= 12 ? "PM" : "AM";
    const display_hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${display_hour} ${period}`;
  };

  const period = `${format_hour(peak_start)}–${format_hour((peak_start + 2) % 24)}`;
  return { period, count: max_count };
}

function calculate_avg_message_length(messages: Flat_Message[]) {
  if (messages.length === 0) return 0;
  const total_length = messages.reduce((sum, m) => sum + m.content.length, 0);
  return total_length / messages.length;
}

function get_longest_message(messages: Flat_Message[]) {
  if (messages.length === 0) return { length: 0 };
  const longest = messages.reduce((max, m) => (m.content.length > max.content.length ? m : max));
  return { length: longest.content.length };
}

function calculate_emoji_stats(messages: Flat_Message[]) {
  if (messages.length === 0) return { count: 0, percentage: 0 };
  const emoji_regex = /\p{Emoji_Presentation}|\p{Emoji}\uFE0F/gu;
  const count = messages.filter((m) => emoji_regex.test(m.content)).length;
  return { count, percentage: Math.round((count / messages.length) * 100) };
}

function calculate_mention_stats(messages: Flat_Message[]) {
  if (messages.length === 0) return { count: 0, percentage: 0 };
  const mention_regex = /@\w+/g;
  const count = messages.filter((m) => mention_regex.test(m.content)).length;
  return { count, percentage: Math.round((count / messages.length) * 100) };
}
