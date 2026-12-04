import { LogIn } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";

export default function Empty_Login_History() {
  return (
    <Data_Section_Card
      value="login-history"
      title="Login History"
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
