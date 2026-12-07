"use client";

import { Heart, UserCheck, Users } from "lucide-react";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { useData_store } from "@/stores/useData_store";

export default function Profile_Header() {
  const profile = useData_store((state) => state.profile)!;
  const profile_photo = profile["Profile Info"].ProfileMap.profilePhoto;
  const display_name = profile["Profile Info"].ProfileMap.displayName;
  const username = profile["Profile Info"].ProfileMap.userName;
  const biodescription = profile["Profile Info"].ProfileMap.bioDescription;
  const follower_count = profile["Profile Info"].ProfileMap.followerCount;
  const following_count = profile["Profile Info"].ProfileMap.followingCount;
  const likes_received = to_count(profile["Profile Info"].ProfileMap.likesReceived);

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      {profile_photo && profile_photo !== "None" && (
        <div className="flex-shrink-0">
          <div className="relative h-32 w-32 overflow-hidden rounded-full border-4 border-border">
            <img
              src={profile_photo}
              alt={display_name || username}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      )}

      <div className="min-w-0 flex-1 space-y-3">
        <div>
          {display_name && (
            <p className="text-2xl font-bold text-balance wrap-anywhere text-foreground">{display_name}</p>
          )}
          <p className="text-lg wrap-anywhere text-muted-foreground">@{username}</p>
        </div>

        {biodescription && biodescription !== "None" && (
          <p className="text-sm wrap-break-word text-foreground/80">{biodescription}</p>
        )}

        <Stat_Grid className="grid-cols-3 sm:grid-cols-3">
          {follower_count !== undefined && (
            <Stat_Tile
              icon={Users}
              label="Followers"
              value={follower_count}
            />
          )}
          {following_count !== undefined && (
            <Stat_Tile
              icon={UserCheck}
              label="Following"
              value={following_count}
            />
          )}
          <Stat_Tile
            icon={Heart}
            label="Likes received"
            value={likes_received}
          />
        </Stat_Grid>
      </div>
    </div>
  );
}

function to_count(value: string) {
  const trimmed = value.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}
