"use client";

import { Hash } from "lucide-react";
import { Section_Body } from "@/components/analytics/shared/Subsection_Heading";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { pluralize } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import Favorite_Hashtags_Section from "./components/Favorite_Hashtags_Section";
import Regular_Hashtags_Section from "./components/Regular_Hashtags_Section";

export default function Hashtag_List() {
  const your_activity_is_valid = useData_store((state) => state.your_activity_is_valid);
  const hashtag_count = useData_store((state) => state.your_activity?.Hashtag.HashtagList.length ?? 0);

  if (!your_activity_is_valid) {
    return (
      <Data_Section_Card
        value="hashtags"
        title="Hashtags"
        icon={<Hash className="h-6 w-6" />}
        has_error
      >
        <Empty_State
          variant="parse_error"
          section="Your Activity"
        />
      </Data_Section_Card>
    );
  }

  return (
    <Data_Section_Card
      value="hashtags"
      title="Hashtags"
      description="Hashtags you've interacted with on TikTok"
      icon={<Hash className="h-6 w-6" />}
      badge={pluralize(hashtag_count, "hashtag", "hashtags")}
    >
      <Section_Body>
        <Favorite_Hashtags_Section />
        <Regular_Hashtags_Section />
      </Section_Body>
    </Data_Section_Card>
  );
}
