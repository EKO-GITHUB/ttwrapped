import { Target } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import { AdInterests } from "@/types/TikTok_Data_Schema";

export default function Ad_Interests_Section({ ad_interests }: { ad_interests: AdInterests }) {
  if (!ad_interests || !ad_interests.AdInterestCategories) return <No_Ad_Interests_Section />;

  return (
    <div>
      <h4 className="mb-3 flex items-center gap-2 font-semibold text-foreground">
        <Target className="h-5 w-5" />
        Ad Interest Categories
      </h4>
      <div className="rounded-lg bg-info-subtle p-4 text-sm text-info-subtle-foreground">
        {ad_interests.AdInterestCategories}
      </div>
    </div>
  );
}

function No_Ad_Interests_Section() {
  return (
    <Empty_State
      variant="no_items"
      icon={Target}
      title="No ad interest categories"
      description="Your export's Ad Interests field is empty, so there are no ad categories to show."
    />
  );
}
