import { Target } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Empty_State from "@/components/custom/Empty_State";
import { AdInterests } from "@/types/TikTok_Data_Schema";

export default function Ad_Interests_Section({ ad_interests }: { ad_interests: AdInterests | undefined }) {
  if (!ad_interests?.AdInterestCategories) return <No_Ad_Interests_Section />;

  return (
    <Subsection
      icon={Target}
      title="Ad interest categories"
    >
      <p className="max-w-prose rounded-lg bg-info-subtle p-4 text-sm wrap-anywhere text-info-subtle-foreground">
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
      title="No ad interest categories"
      description="Your export's Ad Interests field is empty or missing, so there are no ad categories to show."
    />
  );
}
