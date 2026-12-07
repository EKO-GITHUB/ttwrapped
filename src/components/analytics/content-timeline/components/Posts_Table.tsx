"use client";

import { Video } from "lucide-react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { t } from "@/i18n/texts";
import { Post_Item } from "@/types/App_Data_Schema";
import { posts_csv_columns, posts_table_columns } from "./Posts_Table_Columns";

export default function Posts_Table({ posts }: { posts: Post_Item[] }) {
  return (
    <Subsection
      icon={Video}
      title={t("activity.posts_all")}
      count={posts.length}
    >
      <Data_Table
        columns={posts_table_columns}
        rows={posts}
        caption={t("activity.posts_all")}
        initial_sort={{ id: "date", direction: "desc" }}
        sticky_first_column
        csv={{ file_name: "tiktok_posts", columns: posts_csv_columns }}
      />
    </Subsection>
  );
}
