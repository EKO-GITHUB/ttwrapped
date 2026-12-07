"use client";

import { Sparkles } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Export_Image from "@/components/custom/Export_Image";
import { get_web_address } from "@/lib/given_text";
import { useData_store } from "@/stores/useData_store";

export default function AI_Profile() {
  const profile = useData_store((state) => state.profile)!;
  const ai_self = get_web_address(profile["Profile Info"].ProfileMap.aiSelf);

  if (!ai_self) return null;

  return (
    <Subsection
      icon={Sparkles}
      title="AI-generated profile"
    >
      <Export_Image
        src={ai_self}
        alt="AI Self"
        fallback={<p className="text-sm text-muted-foreground">TikTok no longer has this picture.</p>}
        className="size-48 rounded-lg border border-border object-cover"
      />
    </Subsection>
  );
}
