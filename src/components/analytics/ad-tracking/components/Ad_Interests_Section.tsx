import { Target } from "lucide-react";
import { AdInterests } from "@/types/TikTok_Data_Schema";

export default function Ad_Interests_Section({ ad_interests }: { ad_interests: AdInterests }) {
  if (!ad_interests || !ad_interests.AdInterestCategories) return <No_Ad_Interests_Section />;

  return (
    <div>
      <h4 className="mb-3 flex items-center gap-2 font-semibold text-foreground">
        <Target className="h-5 w-5" />
        Ad Interest Categories
      </h4>
      <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800">{ad_interests.AdInterestCategories}</div>
    </div>
  );
}

function No_Ad_Interests_Section() {
  return (
    <div>
      <h4 className="mb-3 flex items-center gap-2 font-semibold text-foreground">
        <Target className="h-5 w-5" />
        Ad Interest Categories
      </h4>
      <p className="text-sm text-muted-foreground">No ad interest categories found.</p>
    </div>
  );
}
