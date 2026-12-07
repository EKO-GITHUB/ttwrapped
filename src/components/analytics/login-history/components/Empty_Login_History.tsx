import { LogIn } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";

export default function Empty_Login_History() {
  return (
    <Data_Section_Card
      value="login-history"
      title={t("account.logins_title")}
      icon={
        <LogIn
          aria-hidden
          className="size-6"
        />
      }
      has_error
    >
      <Empty_State
        variant="parse_error"
        section="Your Activity"
      />
    </Data_Section_Card>
  );
}
