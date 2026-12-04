"use client";

import { TooltipProvider } from "@radix-ui/react-tooltip";
import { ExternalLink, ImageOff } from "lucide-react";
import { useState } from "react";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import Text_Cell from "@/components/analytics/shared/Text_Cell";
import { Badge } from "@/components/ui/badge";
import { Tooltip, Tooltip_Content, Tooltip_Trigger } from "@/components/ui/tooltip";
import { format_count } from "@/lib/format";
import { Post_Item } from "@/types/TikTok_Data_Schema";

export const posts_table_columns: Data_Table_Column<Post_Item>[] = [
  {
    id: "cover_image",
    header: "Preview",
    fit: true,
    cell: (row) => (
      <Post_Thumbnail
        key={row.CoverImage}
        src={row.CoverImage}
      />
    ),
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
      const title = row.Title;
      const display_title = title && title.trim() !== "" ? title : null;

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
      const sound = row.Sound;
      const display_sound = sound && sound.trim() !== "" ? sound : null;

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
      const location = row.Location;
      const display_location = location && location.trim() !== "" ? location : null;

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
    cell: (row) => {
      const link = row.Link;
      const has_link = link && link.trim() !== "";

      if (!has_link) {
        return (
          <Empty_Value
            label="No link"
            className="text-xs"
          />
        );
      }

      return (
        <TooltipProvider>
          <Tooltip delayDuration={200}>
            <Tooltip_Trigger asChild>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-accent"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>View</span>
              </a>
            </Tooltip_Trigger>
            <Tooltip_Content>
              <p>Open on TikTok</p>
            </Tooltip_Content>
          </Tooltip>
        </TooltipProvider>
      );
    },
  },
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
  const [has_error, set_has_error] = useState(false);

  if (!src.trim() || has_error) {
    return (
      <div className="flex size-12 items-center justify-center rounded bg-muted">
        <ImageOff
          aria-hidden
          className="size-5 text-muted-foreground"
        />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      width={48}
      height={48}
      loading="lazy"
      onError={() => set_has_error(true)}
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
