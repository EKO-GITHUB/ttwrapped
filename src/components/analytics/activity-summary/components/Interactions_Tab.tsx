"use client";

import { Activity, Heart, MapPin, Search, Share2, Star } from "lucide-react";
import Activity_Table from "@/components/analytics/shared/Activity_Table";
import Activity_Map from "@/components/custom/Activity_Map";
import DeferredRender from "@/components/custom/DeferredRender";
import { Your_Activity } from "@/types/TikTok_Data_Schema";
import Stat_Card from "./Stat_Card";
import { favorite_videos_columns, likes_columns, searches_columns } from "./table-columns";

export default function Interactions_Tab({ activity }: { activity: Your_Activity }) {
  const like_list = activity["Like List"].ItemFavoriteList;
  const share_history = activity["Share History"].ShareHistoryList;
  const favorite_videos = activity["Favorite Videos"].FavoriteVideoList;
  const search_history = activity.Searches.SearchList;
  const favorite_effects = activity["Favorite Effects"].FavoriteEffectsList;

  return (
    <DeferredRender>
      <div className="grid w-full min-w-0 animate-in grid-cols-1 gap-8 duration-300 fade-in">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="grid grid-cols-1 gap-2">
            <h3 className="flex items-center gap-2 font-semibold text-foreground">
              <Heart className="h-4 w-4" /> Likes Activity ({like_list.length.toLocaleString() ?? "0"})
            </h3>
            <Activity_Map
              data={like_list}
              date_field="date"
              title="Likes Activity"
              singular_label="like"
              plural_label="likes"
              color="red"
            />
          </div>

          <div className="grid gap-2">
            <h3 className="flex items-center gap-2 font-semibold text-foreground">
              <Share2 className="h-4 w-4" /> Shares Activity ({share_history.length.toLocaleString() ?? "0"})
            </h3>
            <Activity_Map
              data={share_history}
              date_field="Date"
              title="Shares Activity"
              singular_label="share"
              plural_label="shares"
              color="green"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Stat_Card
            icon={<Heart className="h-5 w-5" />}
            label="Favorite Videos"
            value={favorite_videos.length.toLocaleString()}
            color="pink"
          />
          <Stat_Card
            icon={<Search className="h-5 w-5" />}
            label="Total Searches"
            value={search_history.length.toLocaleString()}
            color="orange"
          />
          <Stat_Card
            icon={<MapPin className="h-5 w-5" />}
            label="Favorite Effects"
            value={favorite_effects.length.toLocaleString()}
            color="indigo"
          />
          {activity["Favorite Collection"]?.FavoriteCollectionList?.length > 0 && (
            <Stat_Card
              icon={<Activity className="h-5 w-5" />}
              label="Favorite Collections"
              value={activity["Favorite Collection"].FavoriteCollectionList.length.toLocaleString()}
              color="purple"
            />
          )}
        </div>

        <Activity_Table
          rows={favorite_videos}
          columns={favorite_videos_columns}
          title="Favorite Videos"
          icon={<Star className="h-5 w-5" />}
          searchable={true}
          initial_sort={{ id: "date", direction: "desc" }}
        />

        <Activity_Table
          rows={like_list}
          columns={likes_columns}
          title="Liked Videos"
          icon={<Heart className="h-5 w-5" />}
          searchable={true}
          initial_sort={{ id: "date", direction: "desc" }}
        />

        <Activity_Table
          rows={search_history}
          columns={searches_columns}
          title="Search History"
          icon={<Search className="h-5 w-5" />}
          searchable={true}
          initial_sort={{ id: "date", direction: "desc" }}
        />
      </div>
    </DeferredRender>
  );
}
