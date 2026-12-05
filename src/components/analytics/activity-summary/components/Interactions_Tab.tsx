"use client";

import { Bookmark, Heart, Search, Share2, Sparkles, Star } from "lucide-react";
import Activity_Table from "@/components/analytics/shared/Activity_Table";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import DeferredRender from "@/components/custom/DeferredRender";
import { Your_Activity } from "@/types/TikTok_Data_Schema";
import { favorite_videos_columns, likes_columns, searches_columns } from "./table-columns";

export default function Interactions_Tab({ activity }: { activity: Your_Activity }) {
  const like_list = activity["Like List"].ItemFavoriteList;
  const share_history = activity["Share History"].ShareHistoryList;
  const favorite_videos = activity["Favorite Videos"].FavoriteVideoList;
  const search_history = activity.Searches.SearchList;
  const favorite_effects = activity["Favorite Effects"].FavoriteEffectsList ?? [];
  const favorite_collections = activity["Favorite Collection"]?.FavoriteCollectionList ?? [];

  return (
    <DeferredRender>
      <Section_Body className="motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in">
        <Stat_Grid>
          <Stat_Tile
            icon={Star}
            label="Favorite videos"
            value={favorite_videos.length}
          />
          <Stat_Tile
            icon={Search}
            label="Searches"
            value={search_history.length}
          />
          <Stat_Tile
            icon={Sparkles}
            label="Favorite effects"
            value={favorite_effects.length}
          />
          {favorite_collections.length > 0 && (
            <Stat_Tile
              icon={Bookmark}
              label="Favorite collections"
              value={favorite_collections.length}
            />
          )}
        </Stat_Grid>

        <Subsection
          icon={Heart}
          title="Likes per day"
        >
          <Activity_Map
            data={like_list}
            date_field="date"
            title="Likes per day"
            singular_label="like"
            plural_label="likes"
          />
        </Subsection>

        <Subsection
          icon={Share2}
          title="Shares per day"
        >
          <Activity_Map
            data={share_history}
            date_field="Date"
            title="Shares per day"
            singular_label="share"
            plural_label="shares"
          />
        </Subsection>

        <Activity_Table
          rows={favorite_videos}
          columns={favorite_videos_columns}
          title="Favorite videos"
          icon={Star}
          searchable={true}
          initial_sort={{ id: "date", direction: "desc" }}
        />

        <Activity_Table
          rows={like_list}
          columns={likes_columns}
          title="Liked videos"
          icon={Heart}
          searchable={true}
          initial_sort={{ id: "date", direction: "desc" }}
        />

        <Activity_Table
          rows={search_history}
          columns={searches_columns}
          title="Search history"
          icon={Search}
          searchable={true}
          initial_sort={{ id: "date", direction: "desc" }}
        />
      </Section_Body>
    </DeferredRender>
  );
}
