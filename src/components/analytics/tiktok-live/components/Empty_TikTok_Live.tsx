import { Video } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";

export default function Empty_TikTok_Live() {
  return (
    <Data_Section_Card
      value="tiktok-live"
      title={t("account.live_title")}
      icon={<Video className="h-6 w-6" />}
      has_error
    >
      <Empty_State
        variant="parse_error"
        section="Tiktok Live"
      />
    </Data_Section_Card>
  );
}
