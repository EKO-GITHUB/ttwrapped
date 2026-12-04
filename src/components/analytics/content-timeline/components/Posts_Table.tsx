"use client";

import { Video } from "lucide-react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { Post_Item } from "@/types/TikTok_Data_Schema";
import { posts_table_columns } from "./Posts_Table_Columns";

export default function Posts_Table({ posts }: { posts: Post_Item[] }) {
  return (
    <Subsection
      icon={Video}
      title="Posts"
      count={posts.length}
    >
      <Data_Table
        columns={posts_table_columns}
        rows={posts}
        caption="Posts"
        initial_sort={{ id: "date", direction: "desc" }}
        sticky_first_column
      />
    </Subsection>
  );
}
