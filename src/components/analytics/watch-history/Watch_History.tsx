"use client";

import { History } from "lucide-react";
import { WATCH_HISTORY_SECTION } from "@/components/analytics/shared/Dashboard_View";
import { Section_Body } from "@/components/analytics/shared/Subsection_Heading";
import Unreadable_Section from "@/components/analytics/shared/Unreadable_Section";
import DeferredRender from "@/components/custom/DeferredRender";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { get_watch_patterns } from "@/lib/dashboard/watch_patterns";
import { get_watch_views } from "@/lib/dashboard/watch_views";
import { describe_gaps } from "@/lib/describe_gaps";
import { pluralize } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import type { Your_Activity } from "@/types/App_Data_Schema";
import Account_Totals from "./components/Account_Totals";
import Busiest_Days from "./components/Busiest_Days";
import Longest_Sittings from "./components/Longest_Sittings";
import Video_Age_Chart from "./components/Video_Age_Chart";
import Watch_Calendar from "./components/Watch_Calendar";
import Watched_Videos from "./components/Watched_Videos";

export default function Watch_History() {
  const your_activity = useData_store((state) => (state.your_activity_is_valid ? state.your_activity : null));

  if (!your_activity) {
    return (
      <Unreadable_Section
        value={WATCH_HISTORY_SECTION}
        title="Watch History"
        icon={History}
      />
    );
  }

  const video_count = get_watch_views(your_activity["Watch History"].VideoList).length;

  return (
    <Data_Section_Card
      value={WATCH_HISTORY_SECTION}
      title="Watch History"
      description="Busiest days, longest sittings, streaks and every video"
      icon={<History className="size-6" />}
      badge={pluralize(video_count, "video", "videos")}
    >
      <DeferredRender>
        <Watch_History_Content your_activity={your_activity} />
      </DeferredRender>
    </Data_Section_Card>
  );
}

function Watch_History_Content({ your_activity }: { your_activity: Your_Activity }) {
  const views = get_watch_views(your_activity["Watch History"].VideoList);
  const watch_gaps = useData_store((state) => state.watch_gaps);
  const patterns = get_watch_patterns(views, watch_gaps);
  const account_totals = your_activity["Activity Summary"]?.ActivitySummaryMap;

  return (
    <Section_Body>
      {patterns ? (
        <>
          <Watch_Calendar patterns={patterns} />
          {watch_gaps.length > 0 && (
            <p className="max-w-prose text-sm text-muted-foreground">{describe_gaps(watch_gaps)}</p>
          )}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-6">
            <Busiest_Days days={patterns.days} />
            <Longest_Sittings sittings={patterns.sittings} />
          </div>
          <Video_Age_Chart views={views} />
          <Watched_Videos
            views={views}
            your_activity={your_activity}
          />
        </>
      ) : (
        <Empty_State
          variant="no_items"
          icon={History}
          title="No watch history"
          description="Your export lists no videos you watched. TikTok leaves them out when watch history is turned off or was cleared."
        />
      )}
      {account_totals && <Account_Totals totals={account_totals} />}
    </Section_Body>
  );
}
