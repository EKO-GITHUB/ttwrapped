import { MessageSquare } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";

export default function Empty_Comment_History() {
  return (
    <Data_Section_Card
      value="comment-history"
      title={t("activity.comments_title")}
      icon={<MessageSquare className="h-6 w-6" />}
      has_error
    >
      <Empty_State
        variant="parse_error"
        section="Comment"
      />
    </Data_Section_Card>
  );
}
