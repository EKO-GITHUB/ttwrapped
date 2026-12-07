"use client";

import { Heart, UserCheck, Users } from "lucide-react";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import Export_Image from "@/components/custom/Export_Image";
import { t } from "@/i18n/texts";
import { get_given_text } from "@/lib/given_text";
import { useData_store } from "@/stores/useData_store";

export default function Profile_Header() {
  const profile = useData_store((state) => state.profile)!;
  const profile_photo = profile["Profile Info"].ProfileMap.profilePhoto;
  const display_name = get_given_text(profile["Profile Info"].ProfileMap.displayName);
  const username = get_given_text(profile["Profile Info"].ProfileMap.userName);
  const biodescription = get_given_text(profile["Profile Info"].ProfileMap.bioDescription);
  const follower_count = profile["Profile Info"].ProfileMap.followerCount;
  const following_count = profile["Profile Info"].ProfileMap.followingCount;
  const likes_received = to_count(profile["Profile Info"].ProfileMap.likesReceived);

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <Export_Image
        src={profile_photo}
        alt=""
        className="size-32 shrink-0 rounded-full border-4 border-border object-cover"
      />

      <div className="min-w-0 flex-1 space-y-3">
        <div>
          {display_name && (
            <p className="text-2xl font-bold text-balance wrap-anywhere text-foreground">
              <bdi>{display_name}</bdi>
            </p>
          )}
          {username && (
            <p className="text-lg wrap-anywhere text-muted-foreground">
              <bdi>@{username}</bdi>
            </p>
          )}
        </div>

        {biodescription && (
          <p className="text-sm wrap-break-word text-foreground/80">
            <bdi>{biodescription}</bdi>
          </p>
        )}

        <Stat_Grid className="grid-cols-3 sm:grid-cols-3">
          {follower_count !== undefined && (
            <Stat_Tile
              icon={Users}
              label={t("account.profile_followers")}
              value={follower_count}
            />
          )}
          {following_count !== undefined && (
            <Stat_Tile
              icon={UserCheck}
              label={t("account.profile_following")}
              value={following_count}
            />
          )}
          {likes_received !== "" && (
            <Stat_Tile
              icon={Heart}
              label={t("account.profile_likes_received")}
              value={likes_received}
            />
          )}
        </Stat_Grid>
      </div>
    </div>
  );
}

function to_count(value: string) {
  const trimmed = get_given_text(value);
  return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}
