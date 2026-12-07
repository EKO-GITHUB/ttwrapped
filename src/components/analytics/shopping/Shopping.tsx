import { CalendarDays, ShoppingBag } from "lucide-react";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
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

  const browsing_history = tiktok_shop["Product Browsing History"].ProductBrowsingHistories;
  const cart_items = tiktok_shop["Shopping Cart List"].ShoppingCart;

  if (browsing_history.length === 0 && cart_items.length === 0) {
    return <No_Data />;
  }

  return (
    <Data_Section_Card
      value="shopping"
      title={t("account.shop_title")}
      description={t("account.shop_description")}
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
              title={t("account.shop_per_day_title")}
            >
              <Activity_Map
                data={browsing_history}
                date_field="browsing_date"
                title={t("account.shop_per_day_title")}
                describe_count={(count) => t("account.shop_viewed_count", { count })}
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
      title={t("account.shop_title")}
      description={t("account.shop_description")}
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
        title={t("account.shop_empty_title")}
        description={t("account.shop_empty_text")}
      />
    </Data_Section_Card>
  );
}

function shop_badge(viewed: number, in_cart: number) {
  const parts = [];
  if (viewed > 0) parts.push(t("account.shop_badge_viewed", { count: viewed }));
  if (in_cart > 0) parts.push(t("account.shop_badge_in_cart", { count: in_cart }));
  return parts.join(" · ");
}
