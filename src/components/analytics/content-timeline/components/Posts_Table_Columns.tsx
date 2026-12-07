"use client";

import { ImageOff } from "lucide-react";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import Text_Cell from "@/components/analytics/shared/Text_Cell";
import { External_Link } from "@/components/analytics/shared/video_columns";
import Export_Image from "@/components/custom/Export_Image";
import { Badge } from "@/components/ui/badge";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { format_count } from "@/lib/format";
import { get_given_text } from "@/lib/given_text";
import { Post_Item } from "@/types/App_Data_Schema";

export const posts_table_columns: Data_Table_Column<Post_Item>[] = [
  {
    id: "cover_image",
    header: "Preview",
    fit: true,
    cell: (row) => <Post_Thumbnail src={row.CoverImage} />,
  },
  {
    id: "date",
    header: "Date & Time",
    cell: (row) => <Date_Cell date={row.Date} />,
    sort_value: (row) => date_sort_value(row.Date),
  },
  {
    id: "title",
    header: "Caption",
    cell: (row) => {
      const display_title = get_given_text(row.Title);

      if (!display_title) {
        return (
          <Empty_Value
            label="Untitled"
            className="text-sm"
          />
        );
      }

      return (
        <Text_Cell
          text={display_title}
          className="text-sm text-foreground"
        />
      );
    },
  },
  {
    id: "likes",
    header: "Likes",
    align: "end",
    fit: true,
    sort_value: (row) => parseInt(row.Likes, 10) || 0,
    cell: (row) => (
      <span className="text-sm text-foreground tabular-nums">{format_count(parseInt(row.Likes, 10) || 0)}</span>
    ),
  },
  {
    id: "who_can_view",
    header: "Who can view",
    fit: true,
    cell: (row) =>
      row.WhoCanView.trim() ? (
        <Badge variant={PRIVACY_BADGE_VARIANTS[normalize_privacy(row.WhoCanView)]}>{row.WhoCanView}</Badge>
      ) : (
        <Empty_Value
          label="Unknown"
          className="text-xs"
        />
      ),
  },
  {
    id: "engagement",
    header: "Allowed",
    cell: (row) => {
      const allowed = get_allowed_interactions(row);

      if (allowed.length === 0) {
        return (
          <Empty_Value
            label="None"
            className="text-sm"
          />
        );
      }

      return <span className="block min-w-32 text-sm text-foreground">{format_allowed_interactions(allowed)}</span>;
    },
  },
  {
    id: "sound",
    header: "Sound",
    cell: (row) => {
      const display_sound = get_given_text(row.Sound);

      if (!display_sound) {
        return (
          <Empty_Value
            label="No sound"
            className="text-xs"
          />
        );
      }

      return (
        <Text_Cell
          text={display_sound}
          className="text-xs text-muted-foreground"
        />
      );
    },
  },
  {
    id: "location",
    header: "Location",
    fit: true,
    cell: (row) => {
      const display_location = get_given_text(row.Location);

      if (!display_location) {
        return (
          <Empty_Value
            label="No location"
            className="text-xs"
          />
        );
      }

      return <Badge variant="secondary">{display_location}</Badge>;
    },
  },
  {
    id: "link",
    header: "Link",
    fit: true,
    cell: (row) => <External_Link href={row.Link}>Open video</External_Link>,
  },
];

export const posts_csv_columns: Csv_Column<Post_Item>[] = [
  { header: "Posted", date: (row) => row.Date },
  { header: "Caption", value: (row) => row.Title },
  { header: "Likes", value: (row) => parseInt(row.Likes, 10) || 0 },
  { header: "Who can view", value: (row) => row.WhoCanView },
  { header: "Comments allowed", value: (row) => row.AllowComments },
  { header: "Duets allowed", value: (row) => row.AllowDuets },
  { header: "Stitches allowed", value: (row) => row.AllowStitches },
  { header: "Sound", value: (row) => row.Sound },
  { header: "Location", value: (row) => row.Location },
  { header: "Link", value: (row) => row.Link },
];

const PRIVACY_BADGE_VARIANTS = {
  public: "success",
  friends: "info",
  private: "secondary",
  other: "secondary",
} as const;

const INTERACTIONS = [
  { field: "AllowComments", label: "comments" },
  { field: "AllowDuets", label: "duets" },
  { field: "AllowStitches", label: "stitches" },
] as const;

function Post_Thumbnail({ src }: { src: string }) {
  return (
    <Export_Image
      src={src}
      alt=""
      fallback={
        <div className="flex size-12 items-center justify-center rounded bg-muted">
          <ImageOff
            aria-hidden
            className="size-5 text-muted-foreground"
          />
        </div>
      }
      className="size-12 rounded bg-muted object-cover"
    />
  );
}

function normalize_privacy(value: string): keyof typeof PRIVACY_BADGE_VARIANTS {
  const normalized = value.trim().toLowerCase();
  if (normalized.includes("everyone") || normalized.includes("public")) return "public";
  if (normalized.includes("friend") || normalized.includes("follower")) return "friends";
  if (normalized.includes("only") || normalized.includes("private") || normalized === "self") return "private";
  return "other";
}

export function is_allowed(value: string) {
  const normalized = value.trim().toLowerCase();
  return normalized === "yes" || normalized === "1" || normalized === "true";
}

function get_allowed_interactions(row: Post_Item) {
  return INTERACTIONS.filter((interaction) => is_allowed(row[interaction.field])).map(
    (interaction) => interaction.label,
  );
}

function format_allowed_interactions(labels: string[]) {
  const text = labels.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
