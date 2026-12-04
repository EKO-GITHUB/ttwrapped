"use client";

import { UserX } from "lucide-react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Block_List_Item } from "@/types/TikTok_Data_Schema";
import { block_list_table_columns } from "./Block_List_Table_Columns";

export default function Block_List_Table({ blocked_users }: { blocked_users: Block_List_Item[] }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
          <UserX className="h-5 w-5" />
          Blocked Users
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">({blocked_users.length})</span>
        </h4>
      </div>

      <Data_Table
        columns={block_list_table_columns}
        rows={blocked_users}
        caption="Blocked users"
        initial_sort={{ id: "date", direction: "desc" }}
        summary={`(${blocked_users.length} total)`}
      />
    </div>
  );
}
