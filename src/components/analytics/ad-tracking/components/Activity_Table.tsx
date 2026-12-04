"use client";

import Data_Table from "@/components/analytics/shared/Data_Table";
import { Off_TikTok_Activity_DataList } from "@/types/TikTok_Data_Schema";
import { activity_table_columns } from "./table-columns";

export default function Activity_Table({ activities }: { activities: Off_TikTok_Activity_DataList[] }) {
  return (
    <Data_Table
      columns={activity_table_columns}
      rows={activities}
      caption="Off-TikTok activity"
      summary={`(${activities.length} total)`}
    />
  );
}
