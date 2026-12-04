"use client";

import { Shield } from "lucide-react";
import { Setting_Row } from "@/components/analytics/shared/Setting_Row";
import { useData_store } from "@/stores/useData_store";
import Setting_Group from "./Setting_Group";

export default function Privacy_Settings() {
  const app_settings = useData_store((state) => state.app_settings)!;
  const settings = app_settings.Settings.SettingsMap;

  const privacy_settings = [
    { label: "Private account", value: settings["Private Account"] },
    { label: "Allow others to find me", value: settings["Allow Others to Find Me"] },
    { label: "Allow downloads", value: settings["Allow DownLoad"] },
    { label: "Allow reuse of content", value: settings["Allow Reuse of Content"] },
  ];

  return (
    <Setting_Group
      title="Privacy"
      icon={Shield}
    >
      {privacy_settings.map((setting) => (
        <Setting_Row
          key={setting.label}
          label={setting.label}
          value={setting.value}
        />
      ))}
    </Setting_Group>
  );
}
