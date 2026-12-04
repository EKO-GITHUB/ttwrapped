"use client";

import { Settings as SettingsIcon } from "lucide-react";
import { Setting_Row } from "@/components/analytics/shared/Setting_Row";
import { useData_store } from "@/stores/useData_store";
import Setting_Group from "./Setting_Group";

export default function Other_Settings() {
  const app_settings = useData_store((state) => state.app_settings)!;
  const settings = app_settings.Settings.SettingsMap;

  const other_settings = [
    { label: "Personalized ads", value: settings["Personalized Ads"] },
    { label: "App language", value: settings["App Language"] },
    { label: "Web language", value: settings["Web Language"] },
  ];

  return (
    <Setting_Group
      title="Other settings"
      icon={SettingsIcon}
    >
      {other_settings.map((setting) => (
        <Setting_Row
          key={setting.label}
          label={setting.label}
          value={setting.value}
        />
      ))}
    </Setting_Group>
  );
}
