"use client";

import { Users } from "lucide-react";
import { Setting_Row } from "@/components/analytics/shared/Setting_Row";
import { t } from "@/i18n/texts";
import { useData_store } from "@/stores/useData_store";
import Setting_Group from "./Setting_Group";

export default function Discoverability_Settings() {
  const app_settings = useData_store((state) => state.app_settings)!;
  const settings = app_settings.Settings.SettingsMap;

  return (
    <Setting_Group
      title={t("account.settings_discoverability_title")}
      icon={Users}
    >
      <Setting_Row
        label={t("account.settings_suggest_to_facebook")}
        value={settings["Suggest your account to Facebook friends"]}
      />
      <Setting_Row
        label={t("account.settings_suggest_to_contacts")}
        value={settings["Suggest your account to contacts"]}
      />
      <Setting_Row
        label={t("account.settings_suggest_to_links")}
        value={settings["Suggest your account to people who open or send links to you"]}
      />
    </Setting_Group>
  );
}
