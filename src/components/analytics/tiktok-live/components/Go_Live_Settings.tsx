"use client";

import { Settings } from "lucide-react";
import Setting_List, { Setting_Row } from "@/components/analytics/shared/Setting_Row";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { Badge } from "@/components/ui/badge";
import { format_count } from "@/lib/format";

type Live_Settings_Props = {
  go_live_settings: {
    SettingsMap: {
      "Allow agencies to find and invite you": string;
      "Allow others to invite you to co-host in LIVE": string;
      "Allow people to send and receive comments during your LIVE": string;
      "Allow suggested LIVE hosts to invite you to co-host in LIVE": string;
      "Allow viewers to request to go LIVE with you": string;
      "Allow viewers to see and send questions and answers in your LIVE": string;
      "Allow viewers to send you gifts during your LIVE": string;
      "Hide comments that contain the following keywords from your LIVE": string[];
      "Hide potential spam or offensive comments from your LIVE": string;
      "People you assigned to moderate your LIVE": unknown;
      "Show your username and gift information in features with ranking lists": string;
    };
  };
  watch_live_settings: {
    WatchLiveSettingsMap: {
      app: string;
      web: string;
    };
    MostRecentModificationTimeInApp: string;
    MostRecentModificationTimeInWeb: string;
  };
};

export default function Go_Live_Settings({ go_live_settings, watch_live_settings }: Live_Settings_Props) {
  const go_live_settings_map = go_live_settings.SettingsMap;
  const hidden_keywords = go_live_settings_map["Hide comments that contain the following keywords from your LIVE"];

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-6">
      <Subsection
        icon={Settings}
        title="Go LIVE settings"
      >
        <Setting_List>
          {GO_LIVE_SETTING_LABELS.map((label) => (
            <Setting_Row
              key={label}
              label={label}
              value={go_live_settings_map[label]}
            />
          ))}
        </Setting_List>

        {hidden_keywords && hidden_keywords.length > 0 && (
          <div className="grid gap-2">
            <p className="text-sm text-muted-foreground">
              Hidden keywords <span className="tabular-nums">({format_count(hidden_keywords.length)})</span>
            </p>
            <ul className="flex flex-wrap gap-2">
              {hidden_keywords.map((keyword, index) => (
                <li key={index}>
                  <Badge variant="secondary">{keyword}</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Subsection>

      <Subsection
        icon={Settings}
        title="Watch LIVE settings"
        className="content-start"
      >
        <Setting_List>
          <Setting_Row
            label="In the app"
            value={watch_live_settings.WatchLiveSettingsMap.app}
          />
          <Setting_Row
            label="On the web"
            value={watch_live_settings.WatchLiveSettingsMap.web}
          />
        </Setting_List>
      </Subsection>
    </div>
  );
}

const GO_LIVE_SETTING_LABELS = [
  "Allow agencies to find and invite you",
  "Allow others to invite you to co-host in LIVE",
  "Allow people to send and receive comments during your LIVE",
  "Allow suggested LIVE hosts to invite you to co-host in LIVE",
  "Allow viewers to request to go LIVE with you",
  "Allow viewers to see and send questions and answers in your LIVE",
  "Allow viewers to send you gifts during your LIVE",
  "Hide potential spam or offensive comments from your LIVE",
  "Show your username and gift information in features with ranking lists",
] as const;
