import { UserX } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";

export default function Empty_Block_List() {
  return (
    <Data_Section_Card
      value="block-list"
      title={t("account.blocks_title")}
      icon={<UserX className="h-6 w-6" />}
      has_error
    >
      <Empty_State
        variant="parse_error"
        section="App Settings"
      />
    </Data_Section_Card>
  );
}
