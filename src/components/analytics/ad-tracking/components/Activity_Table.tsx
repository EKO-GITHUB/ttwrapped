"use client";

import Data_Table from "@/components/analytics/shared/Data_Table";
import { t } from "@/i18n/texts";
import { Off_TikTok_Activity_DataList } from "@/types/App_Data_Schema";
import { activity_csv_columns, activity_table_columns } from "./table-columns";

export default function Activity_Table({
  activities,
  summary,
}: {
  activities: Off_TikTok_Activity_DataList[];
  summary?: string;
}) {
  return (
    <Data_Table
      columns={activity_table_columns}
      rows={activities}
      caption={t("account.ads_activity_title")}
      initial_sort={{ id: "time", direction: "desc" }}
      summary={summary}
      csv={{ file_name: "tiktok_off_tiktok_activity", columns: activity_csv_columns }}
    />
  );
}
