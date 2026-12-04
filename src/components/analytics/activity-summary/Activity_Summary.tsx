"use client";

import { Activity, Heart, History, Users } from "lucide-react";
import { useMemo, useState } from "react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pluralize } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import type { Your_Activity } from "@/types/TikTok_Data_Schema";
import Interactions_Tab from "./components/Interactions_Tab";
import Overview_Tab from "./components/Overview_Tab";
import Social_Tab from "./components/Social_Tab";
import Watch_History_Tab from "./components/Watch_History_Tab";

export default function Activity_Summary() {
  const your_activity_is_valid = useData_store((state) => state.your_activity_is_valid);
  const your_activity = useData_store((state) => state.your_activity);

  if (!your_activity_is_valid || !your_activity) {
    return (
      <Data_Section_Card
        value="activity-summary"
        title="Activity Summary"
        icon={<Activity className="h-6 w-6" />}
        has_error
      >
        <Empty_State
          variant="parse_error"
          section="Your Activity"
        />
      </Data_Section_Card>
    );
  }

  return <Activity_Summary_Content your_activity={your_activity} />;
}

function Activity_Summary_Content({ your_activity }: { your_activity: Your_Activity }) {
  const [active_tab, set_active_tab] = useState("overview");

  const liked_and_favorited_links = useMemo(() => {
    const liked_links = new Set(your_activity["Like List"].ItemFavoriteList.map((item) => item.link));
    const favorited_links = new Set(your_activity["Favorite Videos"].FavoriteVideoList.map((item) => item.Link));
    return { liked_links, favorited_links };
  }, [your_activity]);

  return (
    <Data_Section_Card
      value="activity-summary"
      title="Activity Summary"
      description="Overview of your activity, watch history, and interactions"
      icon={<Activity className="h-6 w-6" />}
      badge={pluralize(your_activity["Watch History"].VideoList.length, "watch-history entry", "watch-history entries")}
    >
      <Tabs
        value={active_tab}
        onValueChange={set_active_tab}
        className="gap-8"
      >
        <TabsList
          aria-label="Activity summary views"
          className="grid w-full grid-cols-2 sm:inline-flex sm:w-fit"
        >
          <TabsTrigger value="overview">
            <Activity />
            Overview
          </TabsTrigger>
          <TabsTrigger value="watch">
            <History />
            Watch History
          </TabsTrigger>
          <TabsTrigger value="interactions">
            <Heart />
            Interactions
          </TabsTrigger>
          <TabsTrigger value="social">
            <Users />
            Social
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Overview_Tab activity={your_activity} />
        </TabsContent>
        <TabsContent value="watch">
          <Watch_History_Tab
            watch_history={your_activity["Watch History"].VideoList}
            liked_links={liked_and_favorited_links.liked_links}
            favorited_links={liked_and_favorited_links.favorited_links}
          />
        </TabsContent>
        <TabsContent value="interactions">
          <Interactions_Tab activity={your_activity} />
        </TabsContent>
        <TabsContent value="social">
          <Social_Tab activity={your_activity} />
        </TabsContent>
      </Tabs>
    </Data_Section_Card>
  );
}
