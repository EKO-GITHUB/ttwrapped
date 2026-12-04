import { History, Info, MessageCircle, Play, Share2 } from "lucide-react";
import Stat_Grid, { Stat_List, Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { Tooltip, Tooltip_Content, Tooltip_Provider, Tooltip_Trigger } from "@/components/ui/tooltip";
import { format_period_of } from "@/lib/format";
import { Your_Activity } from "@/types/TikTok_Data_Schema";

export default function Overview_Tab({ activity }: { activity: Your_Activity }) {
  const summary = activity["Activity Summary"].ActivitySummaryMap;
  const watch_history = activity["Watch History"].VideoList;
  const like_list = activity["Like List"].ItemFavoriteList;
  const share_history = activity["Share History"].ShareHistoryList;
  const search_history = activity.Searches.SearchList;
  const watch_period = format_period_of(watch_history.map((item) => item.Date));

  return (
    <div className="grid gap-4 motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in">
      <Stat_Grid>
        <Stat_Tile
          size="lg"
          icon={Play}
          label="Videos watched"
          value={summary.videosWatchedToTheEndSinceAccountRegistration}
          detail="To the end, since you joined"
          info={<Views_Info />}
        />
        <Stat_Tile
          size="lg"
          icon={History}
          label="Watch history"
          value={watch_history.length}
          detail={watch_period ? `Entries from ${watch_period}` : "Entries in your export"}
        />
        <Stat_Tile
          size="lg"
          icon={Share2}
          label="Videos shared"
          value={summary.videosSharedSinceAccountRegistration}
          detail="Since you joined"
        />
        <Stat_Tile
          size="lg"
          icon={MessageCircle}
          label="Videos commented on"
          value={summary.videosCommentedOnSinceAccountRegistration}
          detail="Since you joined"
        />
      </Stat_Grid>

      <Stat_List
        items={[
          { label: "Liked videos", value: like_list.length },
          { label: "Searches", value: search_history.length },
          { label: "Shares in your history", value: share_history.length },
        ]}
      />
    </div>
  );
}

function Views_Info() {
  return (
    <Tooltip_Provider>
      <Tooltip>
        <Tooltip_Trigger>
          <Info className="h-4 w-4 text-muted-foreground hover:text-foreground" />
        </Tooltip_Trigger>
        <Tooltip_Content className="max-w-xs">
          <p className="text-xs">
            TikTok counts a view as soon as a video starts playing.
            <a
              href="https://support.tiktok.com/en/using-tiktok/growing-your-audience/analytics"
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 underline"
            >
              Learn more
            </a>
          </p>
        </Tooltip_Content>
      </Tooltip>
    </Tooltip_Provider>
  );
}
