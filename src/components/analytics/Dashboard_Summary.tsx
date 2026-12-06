"use client";

import { Heart, History, MessageCircle, Play } from "lucide-react";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { format_count, format_period_of } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";

/** The dashboard's headline numbers, above the section cards, so the first screen answers "how much?" at a glance. */
export default function Dashboard_Summary() {
  const your_activity = useData_store((state) => (state.your_activity_is_valid ? state.your_activity : null));
  const comment = useData_store((state) => (state.comment_is_valid ? state.comment : null));
  const stats = useData_store((state) => state.stats);

  if (!your_activity && !comment) return null;

  const watch_history = your_activity?.["Watch History"].VideoList ?? [];
  const activity_summary = your_activity?.["Activity Summary"]?.ActivitySummaryMap;
  const watch_period = format_period_of(watch_history.map((item) => item.Date));

  return (
    <section aria-labelledby="dashboard-summary-heading">
      <h2
        id="dashboard-summary-heading"
        className="sr-only"
      >
        Highlights
      </h2>
      <Stat_Grid>
        {your_activity && (
          <>
            {activity_summary && (
              <Stat_Tile
                size="lg"
                icon={Play}
                label="Videos watched to the end"
                value={activity_summary.videosWatchedToTheEndSinceAccountRegistration}
                detail="Since you joined TikTok"
              />
            )}
            <Stat_Tile
              size="lg"
              icon={History}
              label="Watch-history entries"
              value={watch_history.length}
              detail={watch_period ? `In your export, ${watch_period}` : "In your export"}
            />
            <Stat_Tile
              size="lg"
              icon={Heart}
              label="Liked videos"
              value={your_activity["Like List"].ItemFavoriteList.length}
              detail={stats ? `${format_count(stats.like_count)} in the last 12 months` : undefined}
            />
          </>
        )}
        {comment && (
          <Stat_Tile
            size="lg"
            icon={MessageCircle}
            label="Comments"
            value={comment.Comments.CommentsList.length}
            detail={stats ? `${format_count(stats.comment_count)} in the last 12 months` : undefined}
          />
        )}
      </Stat_Grid>
    </section>
  );
}
