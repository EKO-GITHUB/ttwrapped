import { useMemo } from "react";
import Stat_Grid, { Stat_List, Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { t } from "@/i18n/texts";
import { describe_audience, find_audience } from "@/lib/dashboard/audience";
import { format_date, format_month, format_percent, format_period_of, format_relative, to_date } from "@/lib/format";
import { Post_Item } from "@/types/App_Data_Schema";
import { is_allowed } from "./Posts_Table_Columns";

export default function Analytics_Section({ posts }: { posts: Post_Item[] }) {
  const analytics = useMemo(() => {
    const total_posts = posts.length;
    const total_likes = calculate_total_likes(posts);
    const avg_likes = total_posts > 0 ? total_likes / total_posts : 0;
    const most_liked = get_most_liked_post(posts);

    const comments_allowed = calculate_allowed_share(posts, "AllowComments");
    const duets_allowed = calculate_allowed_share(posts, "AllowDuets");
    const stitches_allowed = calculate_allowed_share(posts, "AllowStitches");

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
      comments_allowed,
      duets_allowed,
      stitches_allowed,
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
          label={t("activity.posts_all")}
          value={analytics.total_posts}
          detail={t("activity.posts_average_per_month", { count: analytics.avg_posts_per_month })}
        />
        <Stat_Tile
          size="lg"
          label={t("activity.posts_likes_received")}
          value={analytics.total_likes}
          detail={t("activity.posts_average_likes", { count: analytics.avg_likes })}
        />
        <Stat_Tile
          size="lg"
          label={t("activity.posts_most_liked")}
          value={t("activity.posts_most_liked_value", { count: analytics.most_liked.likes })}
          detail={analytics.most_liked.date ? format_date(analytics.most_liked.date) : undefined}
        />
        <Stat_Tile
          size="lg"
          label={t("activity.posts_most_recent")}
          value={analytics.most_recent_post ? format_date(analytics.most_recent_post) : t("activity.no_value")}
          detail={analytics.most_recent_post ? format_relative(analytics.most_recent_post) : undefined}
        />
      </Stat_Grid>

      <Stat_List
        items={[
          {
            label: t("activity.most_active_month"),
            value: analytics.most_active_month.month,
            detail: t("activity.posts_count", { count: analytics.most_active_month.count }),
          },
          ...(analytics.visibility
            ? [
                {
                  label: t("activity.posts_who_can_view"),
                  value: analytics.visibility.value,
                  detail: t("activity.posts_who_can_view_count", {
                    count: analytics.visibility.count,
                    total: analytics.total_posts,
                  }),
                },
              ]
            : []),
          { label: t("activity.posts_comments_allowed"), value: describe_share_of_posts(analytics.comments_allowed) },
          { label: t("activity.posts_duets_allowed"), value: describe_share_of_posts(analytics.duets_allowed) },
          { label: t("activity.posts_stitches_allowed"), value: describe_share_of_posts(analytics.stitches_allowed) },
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

function describe_share_of_posts(share: number) {
  return t("activity.posts_share_of_posts", { percent: format_percent(share) });
}

function calculate_allowed_share(posts: Post_Item[], field: "AllowComments" | "AllowDuets" | "AllowStitches") {
  if (posts.length === 0) return 0;

  return posts.filter((post) => is_allowed(post[field])).length / posts.length;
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
    return { month: t("activity.no_value"), count: 0 };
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
    const audience = find_audience(post.WhoCanView);
    const value = audience ? describe_audience(audience) : post.WhoCanView.trim();
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  let most_common: { value: string; count: number } | null = null;
  for (const [value, count] of counts) {
    if (!most_common || count > most_common.count) most_common = { value, count };
  }
  return most_common;
}
