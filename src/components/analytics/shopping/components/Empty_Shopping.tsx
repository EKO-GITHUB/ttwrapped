import { ShoppingBag } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";

export default function Empty_Shopping() {
  return (
    <Data_Section_Card
      value="shopping"
      title={t("account.shop_title")}
      icon={
        <ShoppingBag
          aria-hidden
          className="size-6"
        />
      }
      has_error
    >
      <Empty_State
        variant="parse_error"
        section="TikTok Shop"
      />
    </Data_Section_Card>
  );
}
