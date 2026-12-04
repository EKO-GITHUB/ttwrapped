"use client";

import { ShoppingCart } from "lucide-react";
import { useMemo, useState } from "react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shopping_Cart_Item } from "@/types/TikTok_Data_Schema";
import { shopping_cart_columns } from "./cart-columns";

export default function Cart_Table({ cart_items }: { cart_items: Shopping_Cart_Item[] }) {
  const [selected_shop, set_selected_shop] = useState<string>("all");

  const available_shops = useMemo(() => calculate_available_shops(cart_items), [cart_items]);

  const filtered_items = useMemo(() => apply_shop_filter(cart_items, selected_shop), [cart_items, selected_shop]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
          <ShoppingCart className="h-5 w-5" />
          Shopping Cart
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
            ({filtered_items.length} of {cart_items.length})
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
        columns={shopping_cart_columns}
        rows={filtered_items}
        caption="Shopping cart"
        summary={`(${filtered_items.length} total)`}
      />
    </div>
  );
}

function calculate_available_shops(cart_items: Shopping_Cart_Item[]) {
  const shops = new Set(cart_items.map((item) => item.ShopName).filter((shop) => shop && shop.trim() !== ""));
  return Array.from(shops).sort();
}

function apply_shop_filter(cart_items: Shopping_Cart_Item[], selected_shop: string) {
  if (selected_shop === "all") {
    return cart_items;
  }
  return cart_items.filter((item) => item.ShopName === selected_shop);
}
