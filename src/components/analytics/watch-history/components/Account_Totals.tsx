import { MessageCircle, Play, Share2, UserRound } from "lucide-react";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import type { Your_Activity } from "@/types/App_Data_Schema";

type Totals = NonNullable<Your_Activity["Activity Summary"]>["ActivitySummaryMap"];

export default function Account_Totals({ totals }: { totals: Totals }) {
  return (
    <Subsection
      icon={UserRound}
      title="TikTok's own count since you joined"
    >
      <Stat_Grid className="sm:grid-cols-3">
        <Stat_Tile
          icon={Play}
          label="Videos watched to the end"
          value={totals.videosWatchedToTheEndSinceAccountRegistration}
        />
        <Stat_Tile
          icon={Share2}
          label="Videos shared"
          value={totals.videosSharedSinceAccountRegistration}
        />
        <Stat_Tile
          icon={MessageCircle}
          label="Videos commented on"
          value={totals.videosCommentedOnSinceAccountRegistration}
        />
      </Stat_Grid>
      <p className="max-w-prose text-xs text-muted-foreground">
        These totals go back to the start of your account and count a video as watched only when you watched it to the
        end. The lists in your export cover a shorter time, so their numbers differ.
      </p>
    </Subsection>
  );
}
