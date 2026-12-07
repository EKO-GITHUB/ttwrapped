import { useMemo } from "react";
import Stat_Grid, { Stat_List, Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { t } from "@/i18n/texts";
import {
  follow_page_direction,
  format_date,
  format_hour,
  format_month,
  format_percent,
  format_period_of,
  format_relative,
  to_date,
} from "@/lib/format";
import { create_emoji_finder } from "@/stores/story/calculate_story_stats";

export type Flat_Message = { date: number; content: string; conversation_with: string; is_sent: boolean };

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
          label={t("activity.messages_total")}
          value={analytics.total_messages}
          detail={t("activity.messages_sent_and_received", {
            sent: analytics.messages_sent,
            received: analytics.messages_received,
          })}
        />
        <Stat_Tile
          size="lg"
          label={t("activity.messages_conversations")}
          value={analytics.total_conversations}
          detail={t("activity.messages_average_per_conversation", { count: analytics.avg_per_conversation })}
        />
        <Stat_Tile
          size="lg"
          label={t("activity.messages_this_year")}
          value={analytics.messages_this_year}
          detail={t("activity.messages_this_month", { count: analytics.messages_this_month })}
        />
        <Stat_Tile
          size="lg"
          label={t("activity.messages_most_recent")}
          value={analytics.most_recent ? format_date(analytics.most_recent) : t("activity.no_value")}
          detail={analytics.most_recent ? format_relative(analytics.most_recent) : undefined}
        />
      </Stat_Grid>

      <Stat_List
        items={[
          {
            label: t("activity.messages_most_active_conversation"),
            value: analytics.most_active_conversation.username,
            detail: t("activity.messages_count", { count: analytics.most_active_conversation.count }),
          },
          {
            label: t("activity.most_active_month"),
            value: analytics.most_active_month.month,
            detail: t("activity.messages_count", { count: analytics.most_active_month.count }),
          },
          { label: t("activity.messages_sent_received_label"), value: analytics.sent_received_ratio.display },
          {
            label: t("activity.messages_busiest_time"),
            value: analytics.peak_period.period,
            detail: t("activity.messages_count", { count: analytics.peak_period.count }),
          },
          {
            label: t("activity.average_length"),
            value: t("activity.characters_count", { count: analytics.avg_length }),
          },
          {
            label: t("activity.messages_longest"),
            value: t("activity.characters_count", { count: analytics.longest.length }),
          },
          {
            label: t("activity.with_emojis"),
            value: format_percent(analytics.emoji_stats.share),
            detail: t("activity.messages_count", { count: analytics.emoji_stats.count }),
          },
          {
            label: t("activity.with_mentions"),
            value: format_percent(analytics.mention_stats.share),
            detail: t("activity.messages_count", { count: analytics.mention_stats.count }),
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
  return messages.filter((m) => to_date(m.date)?.getFullYear() === current_year).length;
}

function get_messages_this_month(messages: Flat_Message[]) {
  const now = new Date();
  const current_year = now.getFullYear();
  const current_month = now.getMonth();
  return messages.filter((m) => {
    const date = to_date(m.date);
    return date?.getFullYear() === current_year && date.getMonth() === current_month;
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
    const date = to_date(m.date);
    if (!date) return;
    const month_key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    messages_by_month.set(month_key, (messages_by_month.get(month_key) || 0) + 1);
  });
  return messages_by_month;
}

function get_most_active_month(messages_by_month: Map<string, number>) {
  if (messages_by_month.size === 0) return { month: t("activity.no_value"), count: 0 };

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
  if (messages.length === 0) return { username: t("activity.no_value"), count: 0 };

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
  if (messages.length === 0) return { sent: 0, received: 0, display: t("activity.no_value") };

  const sent_count = messages.filter((m) => m.is_sent).length;
  const received_count = messages.length - sent_count;

  const sent_pct = Math.round((sent_count / messages.length) * 100);
  const received_pct = 100 - sent_pct;

  return {
    sent: sent_count,
    received: received_count,
    display: follow_page_direction(
      t("activity.messages_sent_received_value", {
        sent: format_percent(sent_pct / 100),
        received: format_percent(received_pct / 100),
      }),
    ),
  };
}

function get_peak_messaging_period(messages: Flat_Message[]) {
  if (messages.length === 0) return { period: t("activity.no_value"), count: 0 };

  const hours_map = new Map<number, number>();

  messages.forEach((m) => {
    const date = to_date(m.date);
    if (!date) return;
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

  const period = t("activity.messages_busiest_time_value", {
    start: format_hour(peak_start),
    end: format_hour((peak_start + 2) % 24),
  });
  return { period: follow_page_direction(period), count: max_count };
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
  if (messages.length === 0) return { count: 0, share: 0 };
  const find_emoji = create_emoji_finder();
  const count = messages.filter((m) => find_emoji(m.content).size > 0).length;
  return { count, share: count / messages.length };
}

function calculate_mention_stats(messages: Flat_Message[]) {
  if (messages.length === 0) return { count: 0, share: 0 };
  const mention_regex = /@[\p{L}\p{N}_]/u;
  const count = messages.filter((m) => mention_regex.test(m.content)).length;
  return { count, share: count / messages.length };
}
