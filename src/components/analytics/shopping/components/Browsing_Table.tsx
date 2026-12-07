"use client";

import { Eye } from "lucide-react";
import { useMemo, useState } from "react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import Filter_Bar, { Filter_Select } from "@/components/analytics/shared/Filter_Bar";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { get_locale, t } from "@/i18n/texts";
import { Product_Browsing_History_Item } from "@/types/App_Data_Schema";
import { browsing_history_columns, browsing_history_csv_columns } from "./browsing-columns";

export default function Browsing_Table({ browsing_history }: { browsing_history: Product_Browsing_History_Item[] }) {
  const [selected_shop, set_selected_shop] = useState<string>("all");

  const available_shops = useMemo(() => calculate_available_shops(browsing_history), [browsing_history]);

  const filtered_items = useMemo(
    () => apply_shop_filter(browsing_history, selected_shop),
    [browsing_history, selected_shop],
  );

  const is_filtered = selected_shop !== "all";

  return (
    <Subsection
      icon={Eye}
      title={t("account.shop_viewed_table_title")}
      count={browsing_history.length}
    >
      {available_shops.length > 0 && (
        <Filter_Bar
          has_active_filters={is_filtered}
          on_clear_filters={() => set_selected_shop("all")}
        >
          <Filter_Select
            label={t("account.shop_table_shop")}
            value={selected_shop}
            on_change={set_selected_shop}
            options={available_shops}
            all_label={t("account.shop_filter_all_shops")}
          />
        </Filter_Bar>
      )}

      <Data_Table
        columns={browsing_history_columns}
        rows={filtered_items}
        caption={t("account.shop_viewed_table_title")}
        initial_sort={{ id: "date", direction: "desc" }}
        summary={is_filtered ? t("shared.table_filtered_from", { total: browsing_history.length }) : undefined}
        csv={{ file_name: "tiktok_products_viewed", columns: browsing_history_csv_columns }}
      />
    </Subsection>
  );
}

function calculate_available_shops(browsing_history: Product_Browsing_History_Item[]) {
  const shops = new Set(browsing_history.map((item) => item.shop_name).filter((shop) => shop && shop.trim() !== ""));
  return Array.from(shops).sort((a, b) => a.localeCompare(b, get_locale()));
}

function apply_shop_filter(browsing_history: Product_Browsing_History_Item[], selected_shop: string) {
  if (selected_shop === "all") {
    return browsing_history;
  }
  return browsing_history.filter((item) => item.shop_name === selected_shop);
}
