import { Heart, History, Star } from "lucide-react";
import Activity_Table from "@/components/analytics/shared/Activity_Table";
import { useDashboard_View, useJump_Target } from "@/components/analytics/shared/Dashboard_View";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import { date_column } from "@/components/analytics/shared/date_column";
import { video_column, video_csv_columns } from "@/components/analytics/shared/video_columns";
import type { Watch_View } from "@/lib/dashboard/watch_views";
import type { Your_Activity } from "@/types/App_Data_Schema";

const VIDEO = { get_link: (row: Watch_View) => row.link, get_date: (row: Watch_View) => row.time };

export default function Watched_Videos({
  views,
  your_activity,
}: {
  views: Watch_View[];
  your_activity: Your_Activity;
}) {
  const { watched_query, set_watched_query } = useDashboard_View();
  const heading_ref = useJump_Target<HTMLHeadingElement>("watched_videos");

  const liked_links = new Set(your_activity["Like List"].ItemFavoriteList.map((item) => item.link));
  const favorite_links = new Set(your_activity["Favorite Videos"].FavoriteVideoList.map((item) => item.Link));

  const columns: Data_Table_Column<Watch_View>[] = [
    { ...date_column((row: Watch_View) => row.time), search_day: (row) => row.day },
    video_column(VIDEO),
    {
      id: "status",
      header: <span className="sr-only">Liked or favorited</span>,
      fit: true,
      cell: (row) => (
        <span className="flex items-center gap-1">
          {liked_links.has(row.link) && (
            <Status_Icon
              icon={Heart}
              label="Liked"
            />
          )}
          {favorite_links.has(row.link) && (
            <Status_Icon
              icon={Star}
              label="Favorited"
            />
          )}
        </span>
      ),
    },
  ];

  return (
    <Activity_Table
      rows={views}
      columns={columns}
      title="Every video"
      icon={History}
      heading_ref={heading_ref}
      search_hint="A date or a video link"
      note="A day runs until 5 AM, so a late night counts as the evening before."
      query={watched_query}
      on_query_change={set_watched_query}
      initial_sort={{ id: "date", direction: "desc" }}
      page_size={10}
      csv={{
        file_name: "tiktok_watch_history",
        columns: [
          { header: "Watched", date: (row) => row.time },
          ...video_csv_columns(VIDEO),
          { header: "Liked", value: (row) => (liked_links.has(row.link) ? "yes" : "") },
          { header: "Favorited", value: (row) => (favorite_links.has(row.link) ? "yes" : "") },
        ],
      }}
    />
  );
}

function Status_Icon({ icon: Icon, label }: { icon: typeof Heart; label: string }) {
  return (
    <span title={label}>
      <Icon
        aria-hidden
        className="size-4 fill-current text-muted-foreground"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
