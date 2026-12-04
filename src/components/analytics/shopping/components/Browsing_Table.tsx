"use client";

import { Eye } from "lucide-react";
import { useMemo, useState } from "react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Product_Browsing_History_Item } from "@/types/TikTok_Data_Schema";
import { browsing_history_columns } from "./browsing-columns";

export default function Browsing_Table({ browsing_history }: { browsing_history: Product_Browsing_History_Item[] }) {
  const [selected_shop, set_selected_shop] = useState<string>("all");

  const available_shops = useMemo(() => calculate_available_shops(browsing_history), [browsing_history]);

  const filtered_items = useMemo(
    () => apply_shop_filter(browsing_history, selected_shop),
    [browsing_history, selected_shop],
  );

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
          <Eye className="h-5 w-5" />
          Browsing History
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
            ({filtered_items.length} of {browsing_history.length})
          </span>
        </h4>
      </div>

      {available_shops.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-4 dark:border-gray-700 dark:bg-gray-800/50">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Filter by Shop:</label>
            <Select
              value={selected_shop}
              onValueChange={set_selected_shop}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Shops</SelectItem>
                {available_shops.map((shop) => (
                  <SelectItem
                    key={shop}
                    value={shop}
                  >
                    {shop}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selected_shop !== "all" && (
              <button
                onClick={() => set_selected_shop("all")}
                className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      <Data_Table
        columns={browsing_history_columns}
        rows={filtered_items}
        caption="Browsing history"
        summary={`(${filtered_items.length} total)`}
      />
    </div>
  );
}

function calculate_available_shops(browsing_history: Product_Browsing_History_Item[]) {
  const shops = new Set(browsing_history.map((item) => item.shop_name).filter((shop) => shop && shop.trim() !== ""));
  return Array.from(shops).sort();
}

function apply_shop_filter(browsing_history: Product_Browsing_History_Item[], selected_shop: string) {
  if (selected_shop === "all") {
    return browsing_history;
  }
  return browsing_history.filter((item) => item.shop_name === selected_shop);
}
