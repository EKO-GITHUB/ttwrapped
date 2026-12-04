import { MessageCircle } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";

export default function Empty_Direct_Message({ section }: { section: "Direct Message" | "Profile" }) {
  return (
    <Data_Section_Card
      value="direct-message"
      title="Direct Messages"
      icon={<MessageCircle className="h-6 w-6" />}
      has_error
    >
      <Empty_State
        variant="parse_error"
        section={section}
      />
    </Data_Section_Card>
  );
}
