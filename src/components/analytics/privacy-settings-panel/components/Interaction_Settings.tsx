"use client";

import { MessageCircle } from "lucide-react";
import { Setting_Row } from "@/components/analytics/shared/Setting_Row";
import { useData_store } from "@/stores/useData_store";
import Setting_Group from "./Setting_Group";

export default function Interaction_Settings() {
  const app_settings = useData_store((state) => state.app_settings)!;
  const settings = app_settings.Settings.SettingsMap;

  const interaction_settings = [
    { label: "Who can comment", value: settings["Who Can Post Comments"] },
    { label: "Who can send you messages", value: settings["Who Can Send Me Message"] },
    { label: "Who can duet with you", value: settings["Who Can Duet With Me"] },
    { label: "Who can stitch your videos", value: settings["Who Can Stitch with your videos"] },
    { label: "Who can see videos you liked", value: settings["Who Can View Videos I Liked"] },
    { label: "Filter comments", value: settings["Filter Comments"] },
  ];

  return (
    <Setting_Group
      title="Interactions"
      icon={MessageCircle}
    >
      {interaction_settings.map((setting) => (
        <Setting_Row
          key={setting.label}
          label={setting.label}
          value={setting.value}
        />
      ))}
    </Setting_Group>
  );
}
