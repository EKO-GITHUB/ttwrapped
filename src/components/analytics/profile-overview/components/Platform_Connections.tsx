"use client";

import { ExternalLink } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Export_Image from "@/components/custom/Export_Image";
import { t } from "@/i18n/texts";
import { get_given_text } from "@/lib/given_text";
import { useData_store } from "@/stores/useData_store";

export default function Platform_Connections() {
  const profile = useData_store((state) => state.profile)!;
  const platform_info = profile["Profile Info"].ProfileMap.PlatformInfo;

  if (!platform_info || platform_info.length === 0) return null;

  return (
    <Subsection
      icon={ExternalLink}
      title={t("account.profile_platforms_title")}
    >
      <ul className="divide-y divide-border">
        {platform_info.map((platform, index) => (
          <li
            key={index}
            className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
          >
            <Export_Image
              src={platform["Profile Photo"]}
              alt=""
              className="size-12 shrink-0 rounded-full object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="font-medium wrap-anywhere text-foreground">
                <bdi>{platform.Name}</bdi>
              </div>
              <div className="text-sm wrap-anywhere text-muted-foreground">
                <bdi>{platform.Platform}</bdi>
              </div>
              {get_given_text(platform.Description) && (
                <div className="mt-1 text-sm wrap-break-word text-muted-foreground">
                  <bdi>{platform.Description}</bdi>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Subsection>
  );
}
