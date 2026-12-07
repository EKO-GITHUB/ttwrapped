"use client";

import { UserX } from "lucide-react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { t } from "@/i18n/texts";
import { Block_List_Item } from "@/types/App_Data_Schema";
import { block_list_csv_columns, block_list_table_columns } from "./Block_List_Table_Columns";

export default function Block_List_Table({ blocked_users }: { blocked_users: Block_List_Item[] }) {
  return (
    <Subsection
      icon={UserX}
      title={t("account.blocks_table_title")}
      count={blocked_users.length}
    >
      <Data_Table
        columns={block_list_table_columns}
        rows={blocked_users}
        caption={t("account.blocks_table_title")}
        initial_sort={{ id: "date", direction: "desc" }}
        csv={{ file_name: "tiktok_blocked_accounts", columns: block_list_csv_columns }}
      />
    </Subsection>
  );
}
