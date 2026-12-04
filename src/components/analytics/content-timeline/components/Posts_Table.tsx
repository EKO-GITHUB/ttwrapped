"use client";

import { Video } from "lucide-react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Post_Item } from "@/types/TikTok_Data_Schema";
import { posts_table_columns } from "./Posts_Table_Columns";

export default function Posts_Table({ posts }: { posts: Post_Item[] }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
          <Video className="h-5 w-5" />
          Posts
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">({posts.length})</span>
        </h4>
      </div>

      <Data_Table
        columns={posts_table_columns}
        rows={posts}
        caption="Posts"
        initial_sort={{ id: "date", direction: "desc" }}
        summary={`(${posts.length} total)`}
      />
    </div>
  );
}
