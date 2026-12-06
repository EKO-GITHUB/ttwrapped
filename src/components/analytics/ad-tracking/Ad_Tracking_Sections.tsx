"use client";

import { Activity, Target } from "lucide-react";
import { useMemo, useState } from "react";
import Filter_Bar, { Filter_Select } from "@/components/analytics/shared/Filter_Bar";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { format_count, pluralize } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import { Off_TikTok_Activity_DataList } from "@/types/TikTok_Data_Schema";
import Activity_Table from "./components/Activity_Table";
import Ad_Interests_Section from "./components/Ad_Interests_Section";
import { format_event_name } from "./components/table-columns";

export default function Ad_Tracking_Sections() {
  const ads_and_data_is_valid = useData_store((state) => state.ads_and_data_is_valid);
  const ads_and_data = useData_store((state) => state.ads_and_data)!;

  if (!ads_and_data_is_valid)
    return (
      <Data_Section_Card
        value="ad-tracking"
        title="Ads & Tracking"
        icon={<Target className="h-6 w-6" />}
        has_error
      >
        <Empty_State
          variant="parse_error"
          section="Ads and data"
        />
      </Data_Section_Card>
    );

  const has_data =
    ads_and_data["Ad Interests"]?.AdInterestCategories ||
    ads_and_data["Off TikTok Activity"].OffTikTokActivityDataList?.length > 0;

  if (!has_data) return <No_Data />;

  const off_tiktok_activities = ads_and_data["Off TikTok Activity"].OffTikTokActivityDataList ?? [];

  return (
    <Data_Section_Card
      value="ad-tracking"
      title="Ads & Tracking"
      description="Ad interests and off-TikTok activity tracking"
      icon={<Target className="h-6 w-6" />}
      badge={pluralize(off_tiktok_activities.length, "off-TikTok event", "off-TikTok events")}
    >
      <Section_Body>
        <Ad_Interests_Section ad_interests={ads_and_data["Ad Interests"]} />
        <Activity_Section activities={off_tiktok_activities} />
      </Section_Body>
    </Data_Section_Card>
  );
}

function Activity_Section({ activities }: { activities: Off_TikTok_Activity_DataList[] }) {
  const [selected_event, set_selected_event] = useState<string>("all");
  const [selected_source, set_selected_source] = useState<string>("all");

  const available_events = useMemo(() => {
    const filtered_activities =
      selected_source === "all" ? activities : activities.filter((activity) => activity.Source === selected_source);

    const events = new Set(filtered_activities.map((activity) => activity.Event).filter((event) => event.trim()));
    return Array.from(events).sort((a, b) => format_event_name(a).localeCompare(format_event_name(b)));
  }, [activities, selected_source]);

  const available_sources = useMemo(() => {
    const filtered_activities =
      selected_event === "all" ? activities : activities.filter((activity) => activity.Event === selected_event);

    const sources = new Set(filtered_activities.map((activity) => activity.Source).filter((source) => source.trim()));
    return Array.from(sources).sort();
  }, [activities, selected_event]);

  const filtered_activities = useMemo(() => {
    let filtered = activities;

    if (selected_event !== "all") {
      filtered = filtered.filter((activity) => activity.Event === selected_event);
    }

    if (selected_source !== "all") {
      filtered = filtered.filter((activity) => activity.Source === selected_source);
    }

    return filtered;
  }, [activities, selected_event, selected_source]);

  const has_active_filters = selected_event !== "all" || selected_source !== "all";

  const clear_all_filters = () => {
    set_selected_event("all");
    set_selected_source("all");
  };

  return (
    <Subsection
      icon={Activity}
      title="Off-TikTok activity"
      count={activities.length}
    >
      <Filter_Bar
        has_active_filters={has_active_filters}
        on_clear_filters={clear_all_filters}
      >
        <Filter_Select
          label="Event"
          value={selected_event}
          on_change={set_selected_event}
          options={available_events}
          all_label="All events"
          format_option={format_event_name}
        />
        <Filter_Select
          label="Source"
          value={selected_source}
          on_change={set_selected_source}
          options={available_sources}
          all_label="All sources"
        />
      </Filter_Bar>

      <Activity_Table
        activities={filtered_activities}
        summary={has_active_filters ? `(filtered from ${format_count(activities.length)})` : undefined}
      />
    </Subsection>
  );
}

function No_Data() {
  return (
    <Data_Section_Card
      value="ad-tracking"
      title="Ads & Tracking"
      icon={<Target className="h-6 w-6" />}
    >
      <Empty_State
        variant="no_items"
        icon={Target}
        title="No ad or tracking data"
        description="Your export has no ad interest categories and no off-TikTok activity, so there is nothing to show here."
      />
    </Data_Section_Card>
  );
}
