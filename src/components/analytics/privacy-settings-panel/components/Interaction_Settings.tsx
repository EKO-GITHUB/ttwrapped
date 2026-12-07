"use client";

import { MessageCircle } from "lucide-react";
import { Setting_Row } from "@/components/analytics/shared/Setting_Row";
import { t } from "@/i18n/texts";
import { useData_store } from "@/stores/useData_store";
import Setting_Group from "./Setting_Group";

export default function Interaction_Settings() {
  const app_settings = useData_store((state) => state.app_settings)!;
  const settings = app_settings.Settings.SettingsMap;

  return (
    <Setting_Group
      title={t("account.settings_interactions_title")}
      icon={MessageCircle}
    >
      <Setting_Row
        label={t("account.settings_who_can_comment")}
        value={settings["Who Can Post Comments"]}
      />
      <Setting_Row
        label={t("account.settings_who_can_message")}
        value={settings["Who Can Send Me Message"]}
      />
      <Setting_Row
        label={t("account.settings_who_can_duet")}
        value={settings["Who Can Duet With Me"]}
      />
      <Setting_Row
        label={t("account.settings_who_can_stitch")}
        value={settings["Who Can Stitch with your videos"]}
      />
      <Setting_Row
        label={t("account.settings_who_can_see_likes")}
        value={settings["Who Can View Videos I Liked"]}
      />
      <Setting_Row
        label={t("account.settings_filter_comments")}
        value={settings["Filter Comments"]}
      />
    </Setting_Group>
  );
}
