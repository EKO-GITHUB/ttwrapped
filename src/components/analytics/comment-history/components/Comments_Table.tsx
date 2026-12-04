"use client";

import { MessageSquare } from "lucide-react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { Comment_Item } from "@/types/TikTok_Data_Schema";
import { comments_table_columns } from "./Comments_Table_Columns";

export default function Comments_Table({ comments }: { comments: Comment_Item[] }) {
  return (
    <Subsection
      icon={MessageSquare}
      title="Comments"
      count={comments.length}
    >
      <Data_Table
        columns={comments_table_columns}
        rows={comments}
        caption="Comments"
        initial_sort={{ id: "date", direction: "desc" }}
      />
    </Subsection>
  );
}
