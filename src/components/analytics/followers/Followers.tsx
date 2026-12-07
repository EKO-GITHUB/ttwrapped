"use client";

import { UserCheck, Users } from "lucide-react";
import Activity_Table from "@/components/analytics/shared/Activity_Table";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import { Section_Body } from "@/components/analytics/shared/Subsection_Heading";
import Unreadable_Section from "@/components/analytics/shared/Unreadable_Section";
import { date_column } from "@/components/analytics/shared/date_column";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { format_count } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import type { Your_Activity } from "@/types/App_Data_Schema";

type Account = Your_Activity["Follower"]["FansList"][number];

const SECTION = "followers";
const TITLE = t("activity.followers_title");

export default function Followers() {
  const your_activity = useData_store((state) => (state.your_activity_is_valid ? state.your_activity : null));

  if (!your_activity) {
    return (
      <Unreadable_Section
        value={SECTION}
        title={TITLE}
        icon={Users}
      />
    );
  }

  const followers = your_activity.Follower.FansList;
  const following = your_activity.Following.Following;

  return (
    <Data_Section_Card
      value={SECTION}
      title={TITLE}
      description={t("activity.followers_description")}
      icon={<Users className="size-6" />}
      badge={`${format_count(followers.length)} · ${format_count(following.length)}`}
    >
      <Section_Body>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-6">
          <Activity_Table
            rows={followers}
            columns={ACCOUNT_COLUMNS}
            title={t("activity.followers_followers")}
            icon={Users}
            search_hint={t("activity.hint_name_or_date")}
            initial_sort={{ id: "date", direction: "desc" }}
            page_size={10}
            csv={{ file_name: "tiktok_followers", columns: ACCOUNT_CSV_COLUMNS }}
          />
          <Activity_Table
            rows={following}
            columns={ACCOUNT_COLUMNS}
            title={t("activity.followers_following")}
            icon={UserCheck}
            search_hint={t("activity.hint_name_or_date")}
            initial_sort={{ id: "date", direction: "desc" }}
            page_size={10}
            csv={{ file_name: "tiktok_following", columns: ACCOUNT_CSV_COLUMNS }}
          />
        </div>
      </Section_Body>
    </Data_Section_Card>
  );
}

const ACCOUNT_COLUMNS: Data_Table_Column<Account>[] = [
  {
    id: "username",
    header: t("activity.followers_table_username"),
    cell: (row) => <bdi className="font-medium wrap-anywhere text-foreground">@{row.UserName}</bdi>,
    sort_value: (row) => row.UserName,
    search_value: (row) => `@${row.UserName}`,
  },
  date_column((row) => row.Date),
];

const ACCOUNT_CSV_COLUMNS: Csv_Column<Account>[] = [
  { header: t("activity.followers_table_username"), value: (row) => row.UserName },
  { header: t("activity.followers_csv_date"), date: (row) => row.Date },
];
