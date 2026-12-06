import { FileArchive, Heart, History, MessageCircle, Play, Search, Share2, UserRound } from "lucide-react";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { format_period_of } from "@/lib/format";
import { Your_Activity } from "@/types/TikTok_Data_Schema";

export default function Overview_Tab({ activity }: { activity: Your_Activity }) {
  const summary = activity["Activity Summary"]?.ActivitySummaryMap;
  const watch_history = activity["Watch History"].VideoList;
  const like_list = activity["Like List"].ItemFavoriteList;
  const share_history = activity["Share History"].ShareHistoryList;
  const search_history = activity.Searches.SearchList;

  return (
    <Section_Body className="motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in">
      {summary && (
        <Subsection
          icon={UserRound}
          title="Since you joined TikTok"
        >
          <Stat_Grid className="sm:grid-cols-3">
            <Stat_Tile
              size="lg"
              icon={Play}
              label="Videos watched to the end"
              value={summary.videosWatchedToTheEndSinceAccountRegistration}
            />
            <Stat_Tile
              size="lg"
              icon={Share2}
              label="Videos shared"
              value={summary.videosSharedSinceAccountRegistration}
            />
            <Stat_Tile
              size="lg"
              icon={MessageCircle}
              label="Videos commented on"
              value={summary.videosCommentedOnSinceAccountRegistration}
            />
          </Stat_Grid>
          <p className="max-w-prose text-xs text-muted-foreground">
            These are TikTok&apos;s running totals for your account. A video counts as watched only when you watch it to
            the end. The numbers under &ldquo;In your export&rdquo; count the entries listed in your export, so they
            usually differ.
          </p>
        </Subsection>
      )}

      <Subsection
        icon={FileArchive}
        title="In your export"
      >
        <Stat_Grid>
          <Stat_Tile
            icon={History}
            label="Watch-history entries"
            value={watch_history.length}
            detail={format_period_of(watch_history.map((item) => item.Date)) || undefined}
          />
          <Stat_Tile
            icon={Heart}
            label="Liked videos"
            value={like_list.length}
            detail={format_period_of(like_list.map((item) => item.date)) || undefined}
          />
          <Stat_Tile
            icon={Search}
            label="Searches"
            value={search_history.length}
            detail={format_period_of(search_history.map((item) => item.Date)) || undefined}
          />
          <Stat_Tile
            icon={Share2}
            label="Shares"
            value={share_history.length}
            detail={format_period_of(share_history.map((item) => item.Date)) || undefined}
          />
        </Stat_Grid>
      </Subsection>
    </Section_Body>
  );
}
