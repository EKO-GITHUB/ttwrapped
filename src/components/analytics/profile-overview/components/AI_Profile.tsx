"use client";

import { User } from "lucide-react";
import { useData_store } from "@/stores/useData_store";

export default function AI_Profile() {
  const profile = useData_store((state) => state.profile)!;
  const ai_self = profile["Profile Info"].ProfileMap.aiSelf;

  if (!ai_self || ai_self === "None") return null;

  return (
    <div>
      <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground/80">
        <User className="h-4 w-4" />
        AI Generated Profile
      </h4>
      <div className="relative h-48 w-48 overflow-hidden rounded-lg border border-border">
        <img
          src={ai_self}
          alt="AI Self"
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );
}
