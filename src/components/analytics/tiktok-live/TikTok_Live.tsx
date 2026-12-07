"use client";

import { CalendarDays, Video } from "lucide-react";
import { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
import { useData_store } from "@/stores/useData_store";
import Analytics_Section from "./components/Analytics_Section";
import Empty_TikTok_Live from "./components/Empty_TikTok_Live";
import Go_Live_Settings from "./components/Go_Live_Settings";
import Live_Streams_Table from "./components/Live_Streams_Table";

export default function TikTok_Live() {
  const tiktok_live_is_valid = useData_store((state) => state.tiktok_live_is_valid);
  const tiktok_live = useData_store((state) => state.tiktok_live)!;

  if (!tiktok_live_is_valid) {
    return <Empty_TikTok_Live />;
  }

  const live_streams = Object.entries(tiktok_live["Watch Live History"].WatchLiveMap)
    .map(([stream_id, stream_data]) => ({ ...stream_data, stream_id }))
    .sort((a, b) => date_sort_value(b.WatchTime) - date_sort_value(a.WatchTime));

  if (live_streams.length === 0) return <No_Live_Streams />;

  return (
    <Data_Section_Card
      value="tiktok-live"
      title={t("account.live_title")}
      description={t("account.live_description")}
      icon={<Video className="h-6 w-6" />}
      badge={t("account.live_badge", { count: live_streams.length })}
    >
      <Section_Body>
        <Analytics_Section live_streams={live_streams} />

        <Go_Live_Settings
          go_live_settings={tiktok_live["Go Live Settings"]}
          watch_live_settings={tiktok_live["Watch Live Settings"]}
        />

        <Subsection
          icon={CalendarDays}
          title={t("account.live_per_day_title")}
        >
          <Activity_Map
            data={live_streams}
            date_field="WatchTime"
            title={t("account.live_calendar_name")}
            describe_count={(count) => t("account.live_stream_count", { count })}
          />
        </Subsection>

        <Live_Streams_Table live_streams={live_streams} />
      </Section_Body>
    </Data_Section_Card>
  );
}

function No_Live_Streams() {
  return (
    <Data_Section_Card
      value="live-watch-history"
      title={t("account.live_empty_card_title")}
      description={t("account.live_description")}
      icon={<Video className="h-6 w-6" />}
    >
      <Empty_State
        variant="no_items"
        icon={Video}
        title={t("account.live_empty_title")}
        description={t("account.live_empty_text")}
      />
    </Data_Section_Card>
  );
}
