"use client";

import { Bookmark, Heart, Repeat2, Share2, Sparkles, Star } from "lucide-react";
import Activity_Table from "@/components/analytics/shared/Activity_Table";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Unreadable_Section from "@/components/analytics/shared/Unreadable_Section";
import { date_column } from "@/components/analytics/shared/date_column";
import { External_Link, video_column, video_csv_columns } from "@/components/analytics/shared/video_columns";
import Activity_Map from "@/components/custom/Activity_Map";
import DeferredRender from "@/components/custom/DeferredRender";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { get_video_id } from "@/lib/dashboard/video_age";
import { format_period_of } from "@/lib/format";
import { get_given_text } from "@/lib/given_text";
import { is_not_exported } from "@/stores/schema_drift";
import { useData_store } from "@/stores/useData_store";
import type { Your_Activity } from "@/types/App_Data_Schema";

type Saved_Video = { date: string; link: string };
type Share = Your_Activity["Share History"]["ShareHistoryList"][number];

const SECTION = "likes-and-shares";
const SHARE_HISTORY = { section: "Your Activity", subsection: "Share History" } as const;
const TITLE = t("activity.likes_title");
const VIDEO = { get_link: (row: Saved_Video) => row.link, get_date: (row: Saved_Video) => row.date };

export default function Likes_And_Shares() {
  const your_activity = useData_store((state) => (state.your_activity_is_valid ? state.your_activity : null));

  if (!your_activity) {
    return (
      <Unreadable_Section
        value={SECTION}
        title={TITLE}
        icon={Heart}
      />
    );
  }

  return (
    <Data_Section_Card
      value={SECTION}
      title={TITLE}
      description={t("activity.likes_description")}
      icon={<Heart className="size-6" />}
      badge={t("activity.likes_count", { count: your_activity["Like List"].ItemFavoriteList.length })}
    >
      <DeferredRender>
        <Likes_And_Shares_Content your_activity={your_activity} />
      </DeferredRender>
    </Data_Section_Card>
  );
}

function Likes_And_Shares_Content({ your_activity }: { your_activity: Your_Activity }) {
  const likes = your_activity["Like List"].ItemFavoriteList;
  const favorites = your_activity["Favorite Videos"].FavoriteVideoList.map((item) => ({
    date: item.Date,
    link: item.Link,
  }));
  const reposts = (your_activity.Reposts?.RepostList ?? []).map((item) => ({ date: item.Date, link: item.Link }));
  const shares = your_activity["Share History"].ShareHistoryList;
  const is_without_shares = useData_store((state) => is_not_exported(state.schema_issues, SHARE_HISTORY));
  const effect_count = your_activity["Favorite Effects"].FavoriteEffectsList.length;
  const collection_count = your_activity["Favorite Collection"].FavoriteCollectionList.length;

  return (
    <Section_Body>
      <Stat_Grid>
        <Stat_Tile
          icon={Heart}
          label={t("activity.likes_liked_videos")}
          value={likes.length}
          detail={format_period_of(likes.map((item) => item.date)) || undefined}
        />
        <Stat_Tile
          icon={Star}
          label={t("activity.likes_favorite_videos")}
          value={favorites.length}
          detail={format_period_of(favorites.map((item) => item.date)) || undefined}
        />
        {!is_without_shares && (
          <Stat_Tile
            icon={Share2}
            label={t("activity.likes_shares")}
            value={shares.length}
            detail={format_period_of(shares.map((item) => item.Date)) || undefined}
          />
        )}
        {reposts.length > 0 && (
          <Stat_Tile
            icon={Repeat2}
            label={t("activity.likes_reposts")}
            value={reposts.length}
            detail={format_period_of(reposts.map((item) => item.date)) || undefined}
          />
        )}
        {effect_count > 0 && (
          <Stat_Tile
            icon={Sparkles}
            label={t("activity.likes_favorite_effects")}
            value={effect_count}
          />
        )}
        {collection_count > 0 && (
          <Stat_Tile
            icon={Bookmark}
            label={t("activity.likes_favorite_collections")}
            value={collection_count}
          />
        )}
      </Stat_Grid>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-6">
        <Activity_Table
          rows={likes}
          columns={SAVED_VIDEO_COLUMNS}
          title={t("activity.likes_liked_videos")}
          icon={Heart}
          search_hint={t("activity.hint_date_or_video_link")}
          initial_sort={{ id: "date", direction: "desc" }}
          page_size={10}
          csv={{ file_name: "tiktok_liked_videos", columns: get_csv_columns(t("activity.likes_csv_liked")) }}
        />
        <Activity_Table
          rows={favorites}
          columns={SAVED_VIDEO_COLUMNS}
          title={t("activity.likes_favorite_videos")}
          icon={Star}
          search_hint={t("activity.hint_date_or_video_link")}
          initial_sort={{ id: "date", direction: "desc" }}
          page_size={10}
          csv={{ file_name: "tiktok_favorite_videos", columns: get_csv_columns(t("activity.likes_csv_favorited")) }}
        />
        {shares.length > 0 && (
          <Activity_Table
            rows={shares}
            columns={SHARE_COLUMNS}
            title={t("activity.likes_shares")}
            icon={Share2}
            search_hint={t("activity.shares_search_hint")}
            initial_sort={{ id: "date", direction: "desc" }}
            page_size={10}
            csv={{ file_name: "tiktok_shares", columns: SHARE_CSV_COLUMNS }}
          />
        )}
        {reposts.length > 0 && (
          <Activity_Table
            rows={reposts}
            columns={SAVED_VIDEO_COLUMNS}
            title={t("activity.likes_reposts")}
            icon={Repeat2}
            search_hint={t("activity.hint_date_or_video_link")}
            initial_sort={{ id: "date", direction: "desc" }}
            page_size={10}
            csv={{ file_name: "tiktok_reposts", columns: get_csv_columns(t("activity.likes_csv_reposted")) }}
          />
        )}
      </div>

      {likes.length > 0 && (
        <Subsection
          icon={Heart}
          title={t("activity.likes_per_day")}
        >
          <Activity_Map
            data={likes}
            date_field="date"
            title={t("activity.likes_per_day")}
            describe_count={(count) => t("activity.likes_count", { count })}
          />
        </Subsection>
      )}

      {shares.length > 0 && (
        <Subsection
          icon={Share2}
          title={t("activity.shares_per_day")}
        >
          <Activity_Map
            data={shares}
            date_field="Date"
            title={t("activity.shares_per_day")}
            describe_count={(count) => t("activity.shares_count", { count })}
          />
        </Subsection>
      )}
    </Section_Body>
  );
}

const SAVED_VIDEO_COLUMNS: Data_Table_Column<Saved_Video>[] = [date_column((row) => row.date), video_column(VIDEO)];

const SHARE_COLUMNS: Data_Table_Column<Share>[] = [
  date_column((row) => row.Date),
  {
    id: "shared",
    header: t("activity.shares_table_shared"),
    cell: (row) => (
      <>
        <span className="block text-foreground">{describe_share(row)}</span>
        <External_Link href={row.Link}>{t("activity.shares_table_open")}</External_Link>
      </>
    ),
    search_value: describe_share,
    search_link: (row) => get_video_id(row.Link) ?? row.Link,
  },
];

const SHARE_CSV_COLUMNS: Csv_Column<Share>[] = [
  { header: t("activity.shares_csv_date"), date: (row) => row.Date },
  { header: t("activity.shares_csv_what"), value: (row) => row.SharedContent },
  { header: t("activity.shares_csv_how"), value: (row) => row.Method },
  { header: t("shared.csv_link"), value: (row) => row.Link },
];

/** TikTok's own words for both: "video · copy". */
function describe_share({ SharedContent, Method }: Share) {
  return (
    [SharedContent, Method].map(get_given_text).filter(Boolean).join(" · ") || t("activity.shares_table_no_details")
  );
}

function get_csv_columns(date_header: string): Csv_Column<Saved_Video>[] {
  return [{ header: date_header, date: (row) => row.date }, ...video_csv_columns(VIDEO)];
}
