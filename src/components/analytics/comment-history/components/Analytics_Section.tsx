import { useMemo } from "react";
import Stat_Grid, { Stat_List, Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { t } from "@/i18n/texts";
import { format_date, format_month, format_percent, format_period_of, format_relative, to_date } from "@/lib/format";
import { create_emoji_finder } from "@/stores/story/calculate_story_stats";
import { Comment_Item } from "@/types/App_Data_Schema";

export default function Analytics_Section({ comments }: { comments: Comment_Item[] }) {
  const analytics = useMemo(() => {
    const total_comments = comments.length;
    const avg_length = calculate_avg_comment_length(comments);
    const longest = get_longest_comment(comments);
    const shortest = get_shortest_comment(comments);
    const median = calculate_median_length(comments);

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
          label={t("activity.comments_all")}
          value={analytics.total_comments}
          detail={t("activity.comments_average_per_month", { count: analytics.avg_per_month })}
        />
        <Stat_Tile
          size="lg"
          label={t("activity.comments_this_year")}
          value={analytics.comments_this_year}
          detail={t("activity.comments_this_month", { count: analytics.comments_this_month })}
        />
        <Stat_Tile
          size="lg"
          label={t("activity.most_active_month")}
          value={analytics.most_active_month.month}
          detail={t("activity.comments_count", { count: analytics.most_active_month.count })}
        />
        <Stat_Tile
          size="lg"
          label={t("activity.comments_most_recent")}
          value={analytics.most_recent ? format_date(analytics.most_recent) : t("activity.no_value")}
          detail={analytics.most_recent ? format_relative(analytics.most_recent) : undefined}
        />
      </Stat_Grid>

      <Stat_List
        items={[
          {
            label: t("activity.average_length"),
            value: t("activity.characters_count", { count: analytics.avg_length }),
          },
          {
            label: t("activity.comments_median_length"),
            value: t("activity.characters_count", { count: analytics.median }),
          },
          {
            label: t("activity.comments_longest"),
            value: t("activity.characters_count", { count: analytics.longest }),
          },
          {
            label: t("activity.comments_shortest"),
            value: t("activity.characters_count", { count: analytics.shortest }),
          },
          {
            label: t("activity.comments_top_emoji"),
            value: analytics.emoji_stats.most_used?.glyph ?? t("activity.no_value"),
            detail:
              analytics.emoji_stats.most_used &&
              t("activity.comments_top_emoji_count", { count: analytics.emoji_stats.most_used.count }),
          },
          {
            label: t("activity.with_emojis"),
            value: format_percent(analytics.emoji_stats.share),
            detail: t("activity.comments_count", { count: analytics.emoji_stats.count }),
          },
          {
            label: t("activity.with_mentions"),
            value: format_percent(analytics.mention_stats.share),
            detail: t("activity.comments_count", { count: analytics.mention_stats.count }),
          },
          {
            label: t("activity.comments_with_hashtags"),
            value: format_percent(analytics.hashtag_stats.share),
            detail: t("activity.comments_count", { count: analytics.hashtag_stats.count }),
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

/** Counted like in the story: by the comments an emoji is in. */
function calculate_emoji_stats(comments: Comment_Item[]) {
  const find_emoji = create_emoji_finder();
  const emoji = new Map<string, { glyph: string; count: number }>();
  let count = 0;
  for (const { comment } of comments) {
    const in_comment = find_emoji(comment);
    if (in_comment.size > 0) count += 1;
    for (const [key, glyph] of in_comment) emoji.set(key, { glyph, count: (emoji.get(key)?.count ?? 0) + 1 });
  }
  const [most_used] = [...emoji.values()].sort((a, b) => b.count - a.count);
  return { count, share: comments.length > 0 ? count / comments.length : 0, most_used };
}

function calculate_mention_stats(comments: Comment_Item[]) {
  if (comments.length === 0) return { count: 0, share: 0 };
  const mention_regex = /@[\p{L}\p{N}_]/u;
  const count = comments.filter((c) => mention_regex.test(c.comment)).length;
  return { count, share: count / comments.length };
}

function calculate_hashtag_stats(comments: Comment_Item[]) {
  if (comments.length === 0) return { count: 0, share: 0 };
  const hashtag_regex = /#[\p{L}\p{N}_]/u;
  const count = comments.filter((c) => hashtag_regex.test(c.comment)).length;
  return { count, share: count / comments.length };
}

function group_comments_by_month(comments: Comment_Item[]) {
  const comments_by_month = new Map<string, number>();
  comments.forEach((c) => {
    const date = to_date(c.date);
    if (!date) return;
    const month_key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    comments_by_month.set(month_key, (comments_by_month.get(month_key) || 0) + 1);
  });
  return comments_by_month;
}

function get_most_active_month(comments_by_month: Map<string, number>) {
  if (comments_by_month.size === 0) return { month: t("activity.no_value"), count: 0 };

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
  return comments.filter((c) => to_date(c.date)?.getFullYear() === current_year).length;
}

function get_comments_this_month(comments: Comment_Item[]) {
  const now = new Date();
  const current_year = now.getFullYear();
  const current_month = now.getMonth();
  return comments.filter((c) => {
    const date = to_date(c.date);
    return date?.getFullYear() === current_year && date.getMonth() === current_month;
  }).length;
}
