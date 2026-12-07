"use client";

import { Settings } from "lucide-react";
import Setting_List, { Setting_Row } from "@/components/analytics/shared/Setting_Row";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { Badge } from "@/components/ui/badge";
import type { Text_Key } from "@/i18n/messages";
import { t } from "@/i18n/texts";
import type { Tiktok_Live } from "@/types/App_Data_Schema";

type Live_Settings_Props = {
  go_live_settings: Tiktok_Live["Go Live Settings"];
  watch_live_settings: Tiktok_Live["Watch Live Settings"];
};

export default function Go_Live_Settings({ go_live_settings, watch_live_settings }: Live_Settings_Props) {
  const go_live_settings_map = go_live_settings.SettingsMap;
  const hidden_keywords = go_live_settings_map["Hide comments that contain the following keywords from your LIVE"];

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-6">
      <Subsection
        icon={Settings}
        title={t("account.live_settings_title")}
      >
        <Setting_List>
          {Object.entries(go_live_settings_map).map(
            ([setting, value]) =>
              typeof value === "string" && (
                <Setting_Row
                  key={setting}
                  label={get_label(setting)}
                  value={value}
                />
              ),
          )}
        </Setting_List>

        {hidden_keywords && hidden_keywords.length > 0 && (
          <div className="grid gap-2">
            <p className="text-sm text-muted-foreground tabular-nums">
              {t("account.live_hidden_keywords", { count: hidden_keywords.length })}
            </p>
            <ul className="flex flex-wrap gap-2">
              {hidden_keywords.map((keyword, index) => (
                <li key={index}>
                  <Badge variant="secondary">
                    <bdi>{keyword}</bdi>
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Subsection>

      <Subsection
        icon={Settings}
        title={t("account.live_watch_settings_title")}
        className="content-start"
      >
        <Setting_List>
          <Setting_Row
            label={t("account.live_watch_setting_app")}
            value={watch_live_settings.WatchLiveSettingsMap.app}
          />
          <Setting_Row
            label={t("account.live_watch_setting_web")}
            value={watch_live_settings.WatchLiveSettingsMap.web}
          />
        </Setting_List>
      </Subsection>
    </div>
  );
}

const SETTING_LABELS: Partial<Record<string, Text_Key>> = {
  "Allow agencies to find and invite you": "account.live_setting_agencies",
  "Allow others to invite you to co-host in LIVE": "account.live_setting_cohost",
  "Allow people to send and receive comments during your LIVE": "account.live_setting_comments",
  "Allow suggested LIVE hosts to invite you to co-host in LIVE": "account.live_setting_suggested_hosts",
  "Allow viewers to request to go LIVE with you": "account.live_setting_join_requests",
  "Allow viewers to see and send questions and answers in your LIVE": "account.live_setting_questions",
  "Allow viewers to send you gifts during your LIVE": "account.live_setting_gifts",
  "Hide potential spam or offensive comments from your LIVE": "account.live_setting_spam",
  "Show your username and gift information in features with ranking lists": "account.live_setting_rankings",
};

function get_label(setting: string) {
  const key = SETTING_LABELS[setting];
  return key ? t(key) : setting;
}
