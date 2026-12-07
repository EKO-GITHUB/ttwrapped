import { MessageCircle, Play, Share2, UserRound } from "lucide-react";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { t } from "@/i18n/texts";
import type { Your_Activity } from "@/types/App_Data_Schema";

type Totals = NonNullable<Your_Activity["Activity Summary"]>["ActivitySummaryMap"];

export default function Account_Totals({ totals }: { totals: Totals }) {
  return (
    <Subsection
      icon={UserRound}
      title={t("watching.totals_title")}
    >
      <Stat_Grid className="sm:grid-cols-3">
        <Stat_Tile
          icon={Play}
          label={t("watching.totals_watched")}
          value={totals.videosWatchedToTheEndSinceAccountRegistration}
        />
        <Stat_Tile
          icon={Share2}
          label={t("watching.totals_shared")}
          value={totals.videosSharedSinceAccountRegistration}
        />
        <Stat_Tile
          icon={MessageCircle}
          label={t("watching.totals_commented")}
          value={totals.videosCommentedOnSinceAccountRegistration}
        />
      </Stat_Grid>
      <p className="max-w-prose text-xs text-muted-foreground">{t("watching.totals_note")}</p>
    </Subsection>
  );
}
