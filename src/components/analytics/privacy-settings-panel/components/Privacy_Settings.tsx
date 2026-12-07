"use client";

import { Lock } from "lucide-react";
import { Setting_Row } from "@/components/analytics/shared/Setting_Row";
import { t } from "@/i18n/texts";
import { useData_store } from "@/stores/useData_store";
import Setting_Group from "./Setting_Group";

export default function Privacy_Settings() {
  const app_settings = useData_store((state) => state.app_settings)!;
  const settings = app_settings.Settings.SettingsMap;

  return (
    <Setting_Group
      title={t("account.settings_privacy_title")}
      icon={Lock}
    >
      <Setting_Row
        label={t("account.settings_private_account")}
        value={settings["Private Account"]}
      />
      <Setting_Row
        label={t("account.settings_find_me")}
        value={settings["Allow Others to Find Me"]}
      />
      <Setting_Row
        label={t("account.settings_downloads")}
        value={settings["Allow DownLoad"]}
      />
      <Setting_Row
        label={t("account.settings_reuse")}
        value={settings["Allow Reuse of Content"]}
      />
    </Setting_Group>
  );
}
