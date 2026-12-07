import { FileVideo } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";

export default function Empty_Content_Timeline() {
  return (
    <Data_Section_Card
      value="content-timeline"
      title={t("activity.posts_title")}
      icon={<FileVideo className="h-6 w-6" />}
      has_error
    >
      <Empty_State
        variant="parse_error"
        section="Post"
      />
    </Data_Section_Card>
  );
}
