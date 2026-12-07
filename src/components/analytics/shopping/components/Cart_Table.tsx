"use client";

import { ShoppingCart } from "lucide-react";
import { useMemo, useState } from "react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import Filter_Bar, { Filter_Select } from "@/components/analytics/shared/Filter_Bar";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { format_count } from "@/lib/format";
import { Shopping_Cart_Item } from "@/types/App_Data_Schema";
import { shopping_cart_columns, shopping_cart_csv_columns } from "./cart-columns";

export default function Cart_Table({ cart_items }: { cart_items: Shopping_Cart_Item[] }) {
  const [selected_shop, set_selected_shop] = useState<string>("all");

  const available_shops = useMemo(() => calculate_available_shops(cart_items), [cart_items]);

  const filtered_items = useMemo(() => apply_shop_filter(cart_items, selected_shop), [cart_items, selected_shop]);

  const is_filtered = selected_shop !== "all";

  return (
    <Subsection
      icon={ShoppingCart}
      title="Shopping cart"
      count={cart_items.length}
    >
      {available_shops.length > 0 && (
        <Filter_Bar
          has_active_filters={is_filtered}
          on_clear_filters={() => set_selected_shop("all")}
        >
          <Filter_Select
            label="Shop"
            value={selected_shop}
            on_change={set_selected_shop}
            options={available_shops}
            all_label="All shops"
          />
        </Filter_Bar>
      )}

      <Data_Table
        columns={shopping_cart_columns}
        rows={filtered_items}
        caption="Shopping cart"
        initial_sort={{ id: "date", direction: "desc" }}
        summary={is_filtered ? `(filtered from ${format_count(cart_items.length)})` : undefined}
        csv={{ file_name: "tiktok_shopping_cart", columns: shopping_cart_csv_columns }}
      />
    </Subsection>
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
