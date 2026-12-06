import { CalendarDays, ShoppingBag } from "lucide-react";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { format_count } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import Analytics_Section from "./components/Analytics_Section";
import Browsing_Table from "./components/Browsing_Table";
import Cart_Table from "./components/Cart_Table";
import Empty_Shopping from "./components/Empty_Shopping";

export default function Shopping() {
  const tiktok_shop_is_valid = useData_store((state) => state.tiktok_shop_is_valid);
  const tiktok_shop = useData_store((state) => state.tiktok_shop)!;

  if (!tiktok_shop_is_valid) {
    return <Empty_Shopping />;
  }

  const browsing_history = tiktok_shop["Product Browsing History"].ProductBrowsingHistories ?? [];
  const cart_items = tiktok_shop["Shopping Cart List"].ShoppingCart ?? [];

  if (browsing_history.length === 0 && cart_items.length === 0) {
    return <No_Data />;
  }

  return (
    <Data_Section_Card
      value="shopping"
      title="TikTok Shop"
      description="Your shopping activity and cart"
      icon={
        <ShoppingBag
          aria-hidden
          className="size-6"
        />
      }
      badge={shop_badge(browsing_history.length, cart_items.length)}
    >
      <Section_Body>
        <Analytics_Section
          browsing_history={browsing_history}
          cart_items={cart_items}
        />

        {browsing_history.length > 0 && (
          <>
            <Subsection
              icon={CalendarDays}
              title="Products viewed per day"
            >
              <Activity_Map
                data={browsing_history}
                date_field="browsing_date"
                title="Products viewed per day"
                singular_label="product viewed"
                plural_label="products viewed"
              />
            </Subsection>
            <Browsing_Table browsing_history={browsing_history} />
          </>
        )}

        {cart_items.length > 0 && <Cart_Table cart_items={cart_items} />}
      </Section_Body>
    </Data_Section_Card>
  );
}

function No_Data() {
  return (
    <Data_Section_Card
      value="shopping"
      title="TikTok Shop"
      description="Your shopping activity and cart"
      icon={
        <ShoppingBag
          aria-hidden
          className="size-6"
        />
      }
    >
      <Empty_State
        variant="no_items"
        icon={ShoppingBag}
        title="No TikTok Shop activity"
        description="Your export has no TikTok Shop browsing or cart history. It fills in after you browse or add items in TikTok Shop and request a new export."
      />
    </Data_Section_Card>
  );
}

function shop_badge(viewed: number, in_cart: number) {
  const parts = [];
  if (viewed > 0) parts.push(`${format_count(viewed)} viewed`);
  if (in_cart > 0) parts.push(`${format_count(in_cart)} in cart`);
  return parts.join(" · ");
}
