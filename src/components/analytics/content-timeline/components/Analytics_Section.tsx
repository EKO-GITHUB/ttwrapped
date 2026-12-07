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
import { Post_Item } from "@/types/App_Data_Schema";
import { is_allowed } from "./Posts_Table_Columns";

export default function Analytics_Section({ posts }: { posts: Post_Item[] }) {
  const analytics = useMemo(() => {
    const total_posts = posts.length;
    const total_likes = calculate_total_likes(posts);
    const avg_likes = total_posts > 0 ? total_likes / total_posts : 0;
    const most_liked = get_most_liked_post(posts);

    const comments_enabled_pct = calculate_engagement_percentage(posts, "AllowComments");
    const duets_enabled_pct = calculate_engagement_percentage(posts, "AllowDuets");
    const stitches_enabled_pct = calculate_engagement_percentage(posts, "AllowStitches");

    const posts_by_month = group_posts_by_month(posts);
    const avg_posts_per_month = total_posts / count_months([...posts_by_month.keys()]);
    const most_recent_post = get_most_recent_post(posts);
    const most_active_month = get_most_active_month(posts_by_month);
    const visibility = get_most_common_visibility(posts);

    return {
      total_posts,
      avg_likes,
      total_likes,
      most_liked,
      comments_enabled_pct,
      duets_enabled_pct,
      stitches_enabled_pct,
      avg_posts_per_month,
      most_recent_post,
      most_active_month,
      visibility,
    };
  }, [posts]);

  return (
    <div className="grid gap-4">
      <Stat_Grid period={format_period_of(posts.map((post) => post.Date))}>
        <Stat_Tile
          size="lg"
          label="Posts"
          value={analytics.total_posts}
          detail={`${format_decimal(analytics.avg_posts_per_month)} a month on average`}
        />
        <Stat_Tile
          size="lg"
          label="Likes received"
          value={analytics.total_likes}
          detail={`${format_decimal(analytics.avg_likes)} per post on average`}
        />
        <Stat_Tile
          size="lg"
          label="Most liked post"
          value={pluralize(analytics.most_liked.likes, "like", "likes")}
          detail={analytics.most_liked.date ? format_date(analytics.most_liked.date) : undefined}
        />
        <Stat_Tile
          size="lg"
          label="Most recent"
          value={analytics.most_recent_post ? format_date(analytics.most_recent_post) : "None"}
          detail={analytics.most_recent_post ? format_relative(analytics.most_recent_post) : undefined}
        />
      </Stat_Grid>

      <Stat_List
        items={[
          {
            label: "Most active month",
            value: analytics.most_active_month.month,
            detail: pluralize(analytics.most_active_month.count, "post", "posts"),
          },
          ...(analytics.visibility
            ? [
                {
                  label: "Who can view",
                  value: analytics.visibility.value,
                  detail: `${format_count(analytics.visibility.count)} of ${pluralize(analytics.total_posts, "post", "posts")}`,
                },
              ]
            : []),
          { label: "Comments allowed", value: `${analytics.comments_enabled_pct}%`, detail: "of posts" },
          { label: "Duets allowed", value: `${analytics.duets_enabled_pct}%`, detail: "of posts" },
          { label: "Stitches allowed", value: `${analytics.stitches_enabled_pct}%`, detail: "of posts" },
        ]}
      />
    </div>
  );
}

function calculate_total_likes(posts: Post_Item[]) {
  return posts.reduce((sum, post) => {
    const likes = parseInt(post.Likes, 10) || 0;
    return sum + likes;
  }, 0);
}

function get_most_liked_post(posts: Post_Item[]) {
  if (posts.length === 0) {
    return { likes: 0, date: null };
  }

  const most_liked = posts.reduce((max, post) => {
    const likes = parseInt(post.Likes, 10) || 0;
    const max_likes = parseInt(max.Likes, 10) || 0;
    return likes > max_likes ? post : max;
  });

  return { likes: parseInt(most_liked.Likes, 10) || 0, date: to_date(most_liked.Date) };
}

function calculate_engagement_percentage(posts: Post_Item[], field: "AllowComments" | "AllowDuets" | "AllowStitches") {
  if (posts.length === 0) return 0;

  const enabled_count = posts.filter((post) => is_allowed(post[field])).length;

  return Math.round((enabled_count / posts.length) * 100);
}

function group_posts_by_month(posts: Post_Item[]) {
  const posts_by_month = new Map<string, number>();

  posts.forEach((post) => {
    const date = to_date(post.Date);
    if (!date) return;
    const month_key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    posts_by_month.set(month_key, (posts_by_month.get(month_key) || 0) + 1);
  });

  return posts_by_month;
}

/** From the first month with a post to the last, with those in between that have none. */
function count_months(month_keys: string[]) {
  const months = month_keys.map((key) => {
    const [year = 0, month = 0] = key.split("-").map(Number);
    return year * 12 + month;
  });
  return months.length > 0 ? Math.max(...months) - Math.min(...months) + 1 : 1;
}

function get_most_recent_post(posts: Post_Item[]) {
  let most_recent: Date | null = null;
  for (const post of posts) {
    const date = to_date(post.Date);
    if (date && (!most_recent || date > most_recent)) most_recent = date;
  }
  return most_recent;
}

function get_most_active_month(posts_by_month: Map<string, number>) {
  if (posts_by_month.size === 0) {
    return { month: "None", count: 0 };
  }

  let most_active = { month: "", count: 0 };

  posts_by_month.forEach((count, month_key) => {
    if (count > most_active.count) {
      most_active = { month: month_key, count };
    }
  });

  const [year = "", month = ""] = most_active.month.split("-");
  return { month: format_month(new Date(parseInt(year), parseInt(month) - 1)), count: most_active.count };
}

function get_most_common_visibility(posts: Post_Item[]) {
  const counts = new Map<string, number>();
  for (const post of posts) {
    const value = post.WhoCanView.trim();
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  let most_common: { value: string; count: number } | null = null;
  for (const [value, count] of counts) {
    if (!most_common || count > most_common.count) most_common = { value, count };
  }
  return most_common;
}
