"use client";

import { ExternalLink, Heart, Star } from "lucide-react";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import type { Your_Activity } from "@/types/TikTok_Data_Schema";

export type Watch_History_Row = Your_Activity["Watch History"]["VideoList"][number] & {
  is_liked: boolean;
  is_favorited: boolean;
};
type Favorite_Video = Your_Activity["Favorite Videos"]["FavoriteVideoList"][number];
type Liked_Video = Your_Activity["Like List"]["ItemFavoriteList"][number];
type Search_Item = Your_Activity["Searches"]["SearchList"][number];
type Social_Item = Your_Activity["Follower"]["FansList"][number];

export const watch_history_columns: Data_Table_Column<Watch_History_Row>[] = [
  date_column((row) => row.Date),
  video_link_column((row) => row.Link, "View Video"),
  {
    id: "status",
    header: <span className="sr-only">Liked or favorited</span>,
    fit: true,
    cell: (row) => {
      if (!row.is_liked && !row.is_favorited) return null;

      return (
        <div className="flex items-center gap-1">
          {row.is_liked && (
            <span title="Liked">
              <Heart
                aria-hidden
                className="size-4 fill-current text-muted-foreground"
              />
              <span className="sr-only">Liked</span>
            </span>
          )}
          {row.is_favorited && (
            <span title="Favorited">
              <Star
                aria-hidden
                className="size-4 fill-current text-muted-foreground"
              />
              <span className="sr-only">Favorited</span>
            </span>
          )}
        </div>
      );
    },
  },
];

export const favorite_videos_columns: Data_Table_Column<Favorite_Video>[] = [
  date_column((row) => row.Date),
  video_link_column((row) => row.Link, "View Video"),
];

export const likes_columns: Data_Table_Column<Liked_Video>[] = [
  date_column((row) => row.date),
  video_link_column((row) => row.link, "View Video"),
];

export const searches_columns: Data_Table_Column<Search_Item>[] = [
  date_column((row) => row.Date),
  {
    id: "search_term",
    header: "Search Term",
    cell: (row) => <span className="font-medium wrap-anywhere text-foreground">{row.SearchTerm}</span>,
    sort_value: (row) => row.SearchTerm,
    search_value: (row) => row.SearchTerm,
  },
];

export const social_columns: Data_Table_Column<Social_Item>[] = [
  {
    id: "username",
    header: "Username",
    cell: (row) => <span className="font-medium wrap-anywhere text-foreground">@{row.UserName}</span>,
    sort_value: (row) => row.UserName,
    search_value: (row) => row.UserName,
  },
  date_column((row) => row.Date),
];

function date_column<Row>(get_date: (row: Row) => string): Data_Table_Column<Row> {
  return {
    id: "date",
    header: "Date & Time",
    cell: (row) => <Date_Cell date={get_date(row)} />,
    sort_value: (row) => date_sort_value(get_date(row)),
    search_value: get_date,
  };
}

function video_link_column<Row>(get_link: (row: Row) => string, label: string): Data_Table_Column<Row> {
  return {
    id: "link",
    header: "Video",
    cell: (row) => (
      <a
        href={get_link(row)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded-sm whitespace-nowrap text-primary hover:underline"
      >
        {label} <ExternalLink className="size-3" />
      </a>
    ),
    search_value: get_link,
  };
}
