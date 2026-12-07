"use client";

import { ExternalLink } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { Instagram_Icon, YouTube_Icon } from "@/components/custom/Brand_Icons";
import Link_Button from "@/components/custom/Link_Button";
import { t } from "@/i18n/texts";
import { get_web_address } from "@/lib/given_text";
import { useData_store } from "@/stores/useData_store";

export default function Connected_Accounts() {
  const profile = useData_store((state) => state.profile)!;
  const instagram_link = get_web_address(profile["Profile Info"].ProfileMap.instagramLink);
  const youtube_link = get_web_address(profile["Profile Info"].ProfileMap.youtubeLink);
  const lemon8_link = get_web_address(profile["Profile Info"].ProfileMap.lemon8Link);

  if (!instagram_link && !youtube_link && !lemon8_link) return null;

  return (
    <Subsection
      icon={ExternalLink}
      title={t("account.profile_accounts_title")}
    >
      <div className="flex flex-wrap gap-3">
        {instagram_link && (
          <Link_Button
            href={instagram_link}
            show_icon={false}
          >
            <Instagram_Icon className="me-2 h-4 w-4" />
            Instagram
          </Link_Button>
        )}
        {youtube_link && (
          <Link_Button
            href={youtube_link}
            show_icon={false}
          >
            <YouTube_Icon className="me-2 h-4 w-4" />
            YouTube
          </Link_Button>
        )}
        {lemon8_link && (
          <Link_Button
            href={lemon8_link}
            show_icon={false}
          >
            <ExternalLink className="me-2 h-4 w-4" />
            Lemon8
          </Link_Button>
        )}
      </div>
    </Subsection>
  );
}
