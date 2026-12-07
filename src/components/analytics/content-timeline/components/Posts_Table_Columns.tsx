"use client";

import { ImageOff } from "lucide-react";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import Text_Cell from "@/components/analytics/shared/Text_Cell";
import { date_column } from "@/components/analytics/shared/date_column";
import { External_Link } from "@/components/analytics/shared/video_columns";
import Export_Image from "@/components/custom/Export_Image";
import { Badge } from "@/components/ui/badge";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { format_count, format_list } from "@/lib/format";
import { get_given_text } from "@/lib/given_text";
import { Post_Item } from "@/types/App_Data_Schema";

export const posts_table_columns: Data_Table_Column<Post_Item>[] = [
  {
    id: "cover_image",
    header: t("activity.posts_table_preview"),
    fit: true,
    cell: (row) => <Post_Thumbnail src={row.CoverImage} />,
  },
  date_column((row) => row.Date),
  {
    id: "title",
    header: t("activity.posts_table_caption"),
    cell: (row) => {
      const display_title = get_given_text(row.Title);

      if (!display_title) {
        return (
          <Empty_Value
            label={t("activity.posts_table_no_caption")}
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
    header: t("activity.posts_table_likes"),
    align: "end",
    fit: true,
    sort_value: (row) => parseInt(row.Likes, 10) || 0,
    cell: (row) => (
      <span className="text-sm text-foreground tabular-nums">{format_count(parseInt(row.Likes, 10) || 0)}</span>
    ),
  },
  {
    id: "who_can_view",
    header: t("activity.posts_who_can_view"),
    fit: true,
    cell: (row) =>
      row.WhoCanView.trim() ? (
        <Badge variant={PRIVACY_BADGE_VARIANTS[normalize_privacy(row.WhoCanView)]}>{row.WhoCanView}</Badge>
      ) : (
        <Empty_Value
          label={t("activity.posts_table_who_can_view_unknown")}
          className="text-xs"
        />
      ),
  },
  {
    id: "engagement",
    header: t("activity.posts_table_allowed"),
    cell: (row) => {
      const allowed = get_allowed_interactions(row);

      if (allowed.length === 0) {
        return (
          <Empty_Value
            label={t("activity.posts_table_nothing_allowed")}
            className="text-sm"
          />
        );
      }

      return <span className="block min-w-32 text-sm text-foreground">{format_list(allowed)}</span>;
    },
  },
  {
    id: "sound",
    header: t("activity.posts_table_sound"),
    cell: (row) => {
      const display_sound = get_given_text(row.Sound);

      if (!display_sound) {
        return (
          <Empty_Value
            label={t("activity.posts_table_no_sound")}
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
    header: t("activity.posts_table_location"),
    fit: true,
    cell: (row) => {
      const display_location = get_given_text(row.Location);

      if (!display_location) {
        return (
          <Empty_Value
            label={t("activity.posts_table_no_location")}
            className="text-xs"
          />
        );
      }

      return (
        <Badge variant="secondary">
          <bdi>{display_location}</bdi>
        </Badge>
      );
    },
  },
  {
    id: "link",
    header: t("activity.posts_table_link"),
    fit: true,
    cell: (row) => <External_Link href={row.Link}>{t("shared.video_open")}</External_Link>,
  },
];

export const posts_csv_columns: Csv_Column<Post_Item>[] = [
  { header: t("activity.posts_csv_date"), date: (row) => row.Date },
  { header: t("activity.posts_table_caption"), value: (row) => row.Title },
  { header: t("activity.posts_table_likes"), value: (row) => parseInt(row.Likes, 10) || 0 },
  { header: t("activity.posts_who_can_view"), value: (row) => row.WhoCanView },
  { header: t("activity.posts_comments_allowed"), value: (row) => row.AllowComments },
  { header: t("activity.posts_duets_allowed"), value: (row) => row.AllowDuets },
  { header: t("activity.posts_stitches_allowed"), value: (row) => row.AllowStitches },
  { header: t("activity.posts_table_sound"), value: (row) => row.Sound },
  { header: t("activity.posts_table_location"), value: (row) => row.Location },
  { header: t("shared.csv_link"), value: (row) => row.Link },
];

const PRIVACY_BADGE_VARIANTS = {
  public: "success",
  friends: "info",
  private: "secondary",
  other: "secondary",
} as const;

const INTERACTIONS = [
  { field: "AllowComments", label: t("activity.posts_table_allowed_comments") },
  { field: "AllowDuets", label: t("activity.posts_table_allowed_duets") },
  { field: "AllowStitches", label: t("activity.posts_table_allowed_stitches") },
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
