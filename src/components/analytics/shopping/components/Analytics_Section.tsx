"use client";

import { useMemo } from "react";
import Stat_Grid, { Stat_List, Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { format_date, format_decimal, format_period_of, pluralize, to_date } from "@/lib/format";
import { Product_Browsing_History_Item, Shopping_Cart_Item } from "@/types/TikTok_Data_Schema";

export default function Analytics_Section({
  browsing_history,
  cart_items,
}: {
  browsing_history: Product_Browsing_History_Item[];
  cart_items: Shopping_Cart_Item[];
}) {
  const analytics = useMemo(() => {
    const browsing_by_day = group_browsing_by_day(browsing_history);
    return {
      total_browsed: browsing_history.length,
      unique_shops_browsed: count_unique(browsing_history.map((item) => item.shop_name)),
      top_browsed_shop: calculate_top_shop(browsing_history.map((item) => item.shop_name)),
      avg_browsing_per_day: calculate_avg_per_day(browsing_by_day),
      peak_browsing_day: calculate_peak_day(browsing_by_day),
      total_cart_items: cart_items.length,
      total_quantity: cart_items.reduce((sum, item) => sum + item.SkuCount, 0),
      unique_shops_in_cart: count_unique(cart_items.map((item) => item.ShopName)),
      top_cart_shop: calculate_top_shop(cart_items.map((item) => item.ShopName)),
    };
  }, [browsing_history, cart_items]);

  const period = format_period_of([
    ...browsing_history.map((item) => item.browsing_date),
    ...cart_items.map((item) => item.CreateTime),
  ]);

  return (
    <div className="grid gap-4">
      <Stat_Grid period={period}>
        <Stat_Tile
          size="lg"
          label="Products viewed"
          value={analytics.total_browsed}
          detail={`In ${pluralize(analytics.unique_shops_browsed, "shop", "shops")}`}
        />
        <Stat_Tile
          size="lg"
          kind="name"
          label="Most viewed shop"
          value={analytics.top_browsed_shop?.name ?? "None"}
          detail={
            analytics.top_browsed_shop
              ? pluralize(analytics.top_browsed_shop.count, "product viewed", "products viewed")
              : undefined
          }
        />
        <Stat_Tile
          size="lg"
          label="Cart items"
          value={analytics.total_cart_items}
          detail={`${pluralize(analytics.total_quantity, "unit", "units")} from ${pluralize(analytics.unique_shops_in_cart, "shop", "shops")}`}
        />
        <Stat_Tile
          size="lg"
          label="Busiest browsing day"
          value={analytics.peak_browsing_day ? format_date(analytics.peak_browsing_day.key) : "None"}
          detail={
            analytics.peak_browsing_day
              ? pluralize(analytics.peak_browsing_day.count, "product viewed", "products viewed")
              : undefined
          }
        />
      </Stat_Grid>

      <Stat_List
        items={[
          {
            label: "Products viewed per active day",
            value: format_decimal(analytics.avg_browsing_per_day),
            detail: "on average",
          },
          {
            label: "Shop with most cart items",
            value: analytics.top_cart_shop?.name ?? "None",
            detail: analytics.top_cart_shop ? pluralize(analytics.top_cart_shop.count, "item", "items") : undefined,
          },
        ]}
      />
    </div>
  );
}

function count_unique(shop_names: string[]) {
  return new Set(shop_names.filter((name) => name && name.trim() !== "")).size;
}

function calculate_top_shop(shop_names: string[]) {
  const shop_counts = new Map<string, number>();
  for (const shop of shop_names) {
    if (shop && shop.trim() !== "") shop_counts.set(shop, (shop_counts.get(shop) ?? 0) + 1);
  }

  let top: { name: string; count: number } | null = null;
  for (const [name, count] of shop_counts) {
    if (!top || count > top.count) top = { name, count };
  }
  return top;
}

function group_browsing_by_day(browsing_history: Product_Browsing_History_Item[]) {
  const by_day = new Map<string, number>();
  for (const item of browsing_history) {
    const date = to_date(item.browsing_date);
    if (!date) continue;
    const day_key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    by_day.set(day_key, (by_day.get(day_key) ?? 0) + 1);
  }
  return by_day;
}

function calculate_avg_per_day(by_day: Map<string, number>) {
  if (by_day.size === 0) return 0;
  const total = Array.from(by_day.values()).reduce((sum, count) => sum + count, 0);
  return total / by_day.size;
}

function calculate_peak_day(by_day: Map<string, number>) {
  let peak: { key: string; count: number } | null = null;
  for (const [key, count] of by_day) {
    if (!peak || count > peak.count) peak = { key, count };
  }
  return peak;
}
