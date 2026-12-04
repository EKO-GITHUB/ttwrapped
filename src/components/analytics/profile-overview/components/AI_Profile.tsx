"use client";

import { Sparkles } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { useData_store } from "@/stores/useData_store";

export default function AI_Profile() {
  const profile = useData_store((state) => state.profile)!;
  const ai_self = profile["Profile Info"].ProfileMap.aiSelf;

  if (!ai_self || ai_self === "None") return null;

  return (
    <Subsection
      icon={Sparkles}
      title="AI-generated profile"
    >
      <div className="relative h-48 w-48 overflow-hidden rounded-lg border border-border">
        <img
          src={ai_self}
          alt="AI Self"
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
    </Subsection>
  );
}
