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
import { Comment_Item } from "@/types/TikTok_Data_Schema";

export default function Analytics_Section({ comments }: { comments: Comment_Item[] }) {
  const analytics = useMemo(() => {
    const total_comments = comments.length;
    const avg_length = calculate_avg_comment_length(comments);
    const longest = get_longest_comment(comments);
    const shortest = get_shortest_comment(comments);
    const median = calculate_median_length(comments);

    const most_used_emoji = get_most_used_emoji(comments);
    const emoji_stats = calculate_emoji_stats(comments);
    const mention_stats = calculate_mention_stats(comments);
    const hashtag_stats = calculate_hashtag_stats(comments);

    const comments_by_month = group_comments_by_month(comments);
    const avg_per_month = comments_by_month.size > 0 ? total_comments / comments_by_month.size : 0;
    const most_recent = get_most_recent_comment(comments);
    const most_active_month = get_most_active_month(comments_by_month);

    const comments_this_year = get_comments_this_year(comments);
    const comments_this_month = get_comments_this_month(comments);

    return {
      total_comments,
      avg_length,
      longest,
      shortest,
      median,
      most_used_emoji,
      emoji_stats,
      mention_stats,
      hashtag_stats,
      avg_per_month,
      most_recent,
      most_active_month,
      comments_this_year,
      comments_this_month,
    };
  }, [comments]);

  return (
    <div className="grid gap-4">
      <Stat_Grid period={format_period_of(comments.map((comment) => comment.date))}>
        <Stat_Tile
          size="lg"
          label="Comments"
          value={analytics.total_comments}
          detail={`${format_decimal(analytics.avg_per_month)} a month on average`}
        />
        <Stat_Tile
          size="lg"
          label="This year"
          value={pluralize(analytics.comments_this_year, "comment", "comments")}
          detail={`${format_count(analytics.comments_this_month)} this month`}
        />
        <Stat_Tile
          size="lg"
          label="Most active month"
          value={analytics.most_active_month.month}
          detail={pluralize(analytics.most_active_month.count, "comment", "comments")}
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
          { label: "Average length", value: `${format_decimal(analytics.avg_length)} characters` },
          { label: "Median length", value: pluralize(analytics.median, "character", "characters") },
          { label: "Longest comment", value: pluralize(analytics.longest, "character", "characters") },
          { label: "Shortest comment", value: pluralize(analytics.shortest, "character", "characters") },
          {
            label: "Most used emoji",
            value: analytics.most_used_emoji.emoji,
            detail:
              analytics.most_used_emoji.count > 0
                ? `used ${pluralize(analytics.most_used_emoji.count, "time", "times")}`
                : undefined,
          },
          {
            label: "With emojis",
            value: `${analytics.emoji_stats.percentage}%`,
            detail: pluralize(analytics.emoji_stats.count, "comment", "comments"),
          },
          {
            label: "With mentions",
            value: `${analytics.mention_stats.percentage}%`,
            detail: pluralize(analytics.mention_stats.count, "comment", "comments"),
          },
          {
            label: "With hashtags",
            value: `${analytics.hashtag_stats.percentage}%`,
            detail: pluralize(analytics.hashtag_stats.count, "comment", "comments"),
          },
        ]}
      />
    </div>
  );
}

function calculate_avg_comment_length(comments: Comment_Item[]) {
  if (comments.length === 0) return 0;
  const total_length = comments.reduce((sum, c) => sum + c.comment.length, 0);
  return total_length / comments.length;
}

function get_longest_comment(comments: Comment_Item[]) {
  if (comments.length === 0) return 0;
  return comments.reduce((max, c) => Math.max(max, c.comment.length), 0);
}

function get_shortest_comment(comments: Comment_Item[]) {
  if (comments.length === 0) return 0;
  const shortest = comments.reduce((min, c) => (c.comment.length < min.comment.length ? c : min));
  return shortest.comment.length;
}

function calculate_median_length(comments: Comment_Item[]) {
  if (comments.length === 0) return 0;
  const lengths = comments.map((c) => c.comment.length).sort((a, b) => a - b);
  const mid = Math.floor(lengths.length / 2);
  const upper = lengths[mid] ?? 0;
  return lengths.length % 2 === 0 ? Math.round(((lengths[mid - 1] ?? upper) + upper) / 2) : upper;
}

function get_most_used_emoji(comments: Comment_Item[]) {
  const emoji_regex = /\p{Emoji_Presentation}|\p{Emoji}\uFE0F/gu;
  const emoji_counts = new Map<string, number>();

  comments.forEach((c) => {
    const emojis = c.comment.match(emoji_regex) || [];
    emojis.forEach((emoji) => {
      emoji_counts.set(emoji, (emoji_counts.get(emoji) || 0) + 1);
    });
  });

  if (emoji_counts.size === 0) return { emoji: "None", count: 0 };

  let most_used = { emoji: "", count: 0 };
  emoji_counts.forEach((count, emoji) => {
    if (count > most_used.count) {
      most_used = { emoji, count };
    }
  });

  return most_used;
}

function calculate_emoji_stats(comments: Comment_Item[]) {
  if (comments.length === 0) return { count: 0, percentage: 0 };
  const emoji_regex = /\p{Emoji_Presentation}|\p{Emoji}\uFE0F/gu;
  const count = comments.filter((c) => emoji_regex.test(c.comment)).length;
  return { count, percentage: Math.round((count / comments.length) * 100) };
}

function calculate_mention_stats(comments: Comment_Item[]) {
  if (comments.length === 0) return { count: 0, percentage: 0 };
  const mention_regex = /@\w+/g;
  const count = comments.filter((c) => mention_regex.test(c.comment)).length;
  return { count, percentage: Math.round((count / comments.length) * 100) };
}

function calculate_hashtag_stats(comments: Comment_Item[]) {
  if (comments.length === 0) return { count: 0, percentage: 0 };
  const hashtag_regex = /#\w+/g;
  const count = comments.filter((c) => hashtag_regex.test(c.comment)).length;
  return { count, percentage: Math.round((count / comments.length) * 100) };
}

function group_comments_by_month(comments: Comment_Item[]) {
  const comments_by_month = new Map<string, number>();
  comments.forEach((c) => {
    const date = new Date(c.date);
    const month_key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    comments_by_month.set(month_key, (comments_by_month.get(month_key) || 0) + 1);
  });
  return comments_by_month;
}

function get_most_active_month(comments_by_month: Map<string, number>) {
  if (comments_by_month.size === 0) return { month: "None", count: 0 };

  let most_active = { month: "", count: 0 };
  comments_by_month.forEach((count, month_key) => {
    if (count > most_active.count) {
      most_active = { month: month_key, count };
    }
  });

  const [year = "", month = ""] = most_active.month.split("-");
  return { month: format_month(new Date(parseInt(year), parseInt(month) - 1)), count: most_active.count };
}

function get_most_recent_comment(comments: Comment_Item[]) {
  let most_recent: Date | null = null;
  for (const comment of comments) {
    const date = to_date(comment.date);
    if (date && (!most_recent || date > most_recent)) most_recent = date;
  }
  return most_recent;
}

function get_comments_this_year(comments: Comment_Item[]) {
  const current_year = new Date().getFullYear();
  return comments.filter((c) => new Date(c.date).getFullYear() === current_year).length;
}

function get_comments_this_month(comments: Comment_Item[]) {
  const now = new Date();
  const current_year = now.getFullYear();
  const current_month = now.getMonth();
  return comments.filter((c) => {
    const date = new Date(c.date);
    return date.getFullYear() === current_year && date.getMonth() === current_month;
  }).length;
}
