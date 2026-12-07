import { Target } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Empty_State from "@/components/custom/Empty_State";
import { t } from "@/i18n/texts";
import { AdInterests } from "@/types/App_Data_Schema";

export default function Ad_Interests_Section({ ad_interests }: { ad_interests: AdInterests | undefined }) {
  if (!ad_interests?.AdInterestCategories) return <No_Ad_Interests_Section />;

  return (
    <Subsection
      icon={Target}
      title={t("account.ads_interests_title")}
    >
      <p
        dir="auto"
        className="max-w-prose rounded-lg bg-info-subtle p-4 text-sm wrap-anywhere text-info-subtle-foreground"
      >
        {ad_interests.AdInterestCategories}
      </p>
    </Subsection>
  );
}

function No_Ad_Interests_Section() {
  return (
    <Empty_State
      variant="no_items"
      icon={Target}
      title={t("account.ads_interests_empty_title")}
      description={t("account.ads_interests_empty_text")}
    />
  );
}
