"use client";

import { Settings as SettingsIcon } from "lucide-react";
import { Setting_Row } from "@/components/analytics/shared/Setting_Row";
import { t } from "@/i18n/texts";
import { useData_store } from "@/stores/useData_store";
import Setting_Group from "./Setting_Group";

export default function Other_Settings() {
  const app_settings = useData_store((state) => state.app_settings)!;
  const settings = app_settings.Settings.SettingsMap;

  return (
    <Setting_Group
      title={t("account.settings_other_title")}
      icon={SettingsIcon}
    >
      <Setting_Row
        label={t("account.settings_personalized_ads")}
        value={settings["Personalized Ads"]}
      />
      <Setting_Row
        label={t("account.settings_app_language")}
        value={settings["App Language"]}
      />
      <Setting_Row
        label={t("account.settings_web_language")}
        value={settings["Web Language"]}
      />
    </Setting_Group>
  );
}
