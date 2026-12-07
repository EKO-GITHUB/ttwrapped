"use client";

import { MessageSquare } from "lucide-react";
import Activity_Table from "@/components/analytics/shared/Activity_Table";
import { t } from "@/i18n/texts";
import { Comment_Item } from "@/types/App_Data_Schema";
import { comments_csv_columns, comments_table_columns } from "./Comments_Table_Columns";

export default function Comments_Table({ comments }: { comments: Comment_Item[] }) {
  return (
    <Activity_Table
      rows={comments}
      columns={comments_table_columns}
      title={t("activity.comments_all")}
      icon={MessageSquare}
      search_hint={t("activity.hint_word_or_date")}
      initial_sort={{ id: "date", direction: "desc" }}
      page_size={10}
      csv={{ file_name: "tiktok_comments", columns: comments_csv_columns }}
    />
  );
}
