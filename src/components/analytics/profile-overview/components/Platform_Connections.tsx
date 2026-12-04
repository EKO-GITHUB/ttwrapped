"use client";

import { ExternalLink } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { useData_store } from "@/stores/useData_store";

export default function Platform_Connections() {
  const profile = useData_store((state) => state.profile)!;
  const platform_info = profile["Profile Info"].ProfileMap.PlatformInfo;

  if (!platform_info || platform_info.length === 0) return null;

  return (
    <Subsection
      icon={ExternalLink}
      title="Platform connections"
    >
      <ul className="divide-y divide-border">
        {platform_info.map((platform, index) => (
          <li
            key={index}
            className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
          >
            {platform["Profile Photo"] && (
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                <img
                  src={platform["Profile Photo"]}
                  alt={platform.Name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="font-medium wrap-anywhere text-foreground">{platform.Name}</div>
              <div className="text-sm wrap-anywhere text-muted-foreground">{platform.Platform}</div>
              {platform.Description && (
                <div className="mt-1 text-sm wrap-break-word text-muted-foreground">{platform.Description}</div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Subsection>
  );
}
