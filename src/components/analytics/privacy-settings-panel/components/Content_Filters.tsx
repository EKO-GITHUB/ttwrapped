"use client";

import { Eye } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { Badge } from "@/components/ui/badge";
import { useData_store } from "@/stores/useData_store";

export default function Content_Filters() {
  const app_settings = useData_store((state) => state.app_settings)!;
  const settings = app_settings.Settings.SettingsMap;

  const following_feed_filters = settings["Content Preferences"]["Keyword filters for videos in Following feed"];
  const for_you_feed_filters = settings["Content Preferences"]["Keyword filters for videos in For You feed"];

  return (
    <>
      {following_feed_filters.length > 0 && (
        <Keyword_Filters
          title="Keywords filtered from your Following feed"
          keywords={following_feed_filters}
        />
      )}
      {for_you_feed_filters.length > 0 && (
        <Keyword_Filters
          title="Keywords filtered from your For You feed"
          keywords={for_you_feed_filters}
        />
      )}
    </>
  );
}

function Keyword_Filters({ title, keywords }: { title: string; keywords: string[] }) {
  return (
    <Subsection
      icon={Eye}
      title={title}
      count={keywords.length}
      className="content-start"
    >
      <ul className="flex flex-wrap gap-2">
        {keywords.map((keyword, index) => (
          <li key={index}>
            <Badge variant="secondary">{keyword}</Badge>
          </li>
        ))}
      </ul>
    </Subsection>
  );
}
