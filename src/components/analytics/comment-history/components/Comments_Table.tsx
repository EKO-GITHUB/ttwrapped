"use client";

import { MessageSquare } from "lucide-react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Comment_Item } from "@/types/TikTok_Data_Schema";
import { comments_table_columns } from "./Comments_Table_Columns";

export default function Comments_Table({ comments }: { comments: Comment_Item[] }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
          <MessageSquare className="h-5 w-5" />
          Comments
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">({comments.length})</span>
        </h4>
      </div>

      <Data_Table
        columns={comments_table_columns}
        rows={comments}
        caption="Comments"
        initial_sort={{ id: "date", direction: "desc" }}
        summary={`(${comments.length} total)`}
      />
    </div>
  );
}
