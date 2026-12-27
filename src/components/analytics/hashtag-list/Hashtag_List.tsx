"use client";

import { Hash } from "lucide-react";
import { Section_Body } from "@/components/analytics/shared/Subsection_Heading";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
import { get_hashtag_key, unique_favorite_hashtags, unique_hashtags } from "@/lib/dashboard/hashtags";
import { useData_store } from "@/stores/useData_store";
import Favorite_Hashtags_Section from "./components/Favorite_Hashtags_Section";
import Regular_Hashtags_Section from "./components/Regular_Hashtags_Section";

export default function Hashtag_List() {
  const your_activity_is_valid = useData_store((state) => state.your_activity_is_valid);
  const your_activity = useData_store((state) => state.your_activity);

  if (!your_activity_is_valid) {
    return (
      <Data_Section_Card
        value="hashtags"
        title={t("activity.hashtags_title")}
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

  const listed = your_activity?.Hashtag.HashtagList ?? [];
  const favorites = your_activity?.["Favorite Hashtags"].FavoriteHashtagList ?? [];
  const hashtags = [...unique_hashtags(listed), ...unique_favorite_hashtags(favorites, listed)];
  const count = new Set(hashtags.map(get_hashtag_key)).size;

  return (
    <Data_Section_Card
      value="hashtags"
      title={t("activity.hashtags_title")}
      description={t("activity.hashtags_description")}
      icon={<Hash className="h-6 w-6" />}
      badge={t("activity.hashtags_count", { count })}
    >
      {count > 0 ? (
        <Section_Body>
          <Favorite_Hashtags_Section />
          <Regular_Hashtags_Section />
        </Section_Body>
      ) : (
        <Empty_State
          variant="no_items"
          icon={Hash}
          title={t("activity.hashtags_empty_title")}
          description={t("activity.hashtags_empty_text")}
        />
      )}
    </Data_Section_Card>
  );
}
