import { TooltipProvider } from "@radix-ui/react-tooltip";
import { ExternalLink, ImageOff, MessageSquare, Repeat2, Split } from "lucide-react";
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
    cell: (row) => {
      const cover_image = row.CoverImage;
      const has_image = cover_image && cover_image.trim() !== "";

      if (!has_image) {
        return (
          <div className="flex h-12 w-12 items-center justify-center rounded bg-muted">
            <ImageOff className="h-5 w-5 text-muted-foreground" />
          </div>
        );
      }

      return (
        <div className="relative h-12 w-12 overflow-hidden rounded">
          <img
            src={cover_image}
            alt="Video thumbnail"
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
      );
    },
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
    header: "Privacy",
    fit: true,
    cell: (row) => {
      const privacy = row.WhoCanView;

      return <Badge variant={get_privacy_badge_variant(privacy)}>{privacy}</Badge>;
    },
  },
  {
    id: "engagement",
    header: "Engagement",
    fit: true,
    cell: (row) => {
      const allow_comments = row.AllowComments.toLowerCase() === "yes" || row.AllowComments === "1";
      const allow_duets = row.AllowDuets.toLowerCase() === "yes" || row.AllowDuets === "1";
      const allow_stitches = row.AllowStitches.toLowerCase() === "yes" || row.AllowStitches === "1";

      const enabled_count = [allow_comments, allow_duets, allow_stitches].filter(Boolean).length;

      return (
        <TooltipProvider>
          <Tooltip delayDuration={200}>
            <Tooltip_Trigger asChild>
              <div className="flex cursor-help items-center gap-1.5">
                <MessageSquare className={`size-3.5 ${allow_comments ? "text-primary" : "text-muted-foreground/40"}`} />
                <Repeat2 className={`size-3.5 ${allow_duets ? "text-primary" : "text-muted-foreground/40"}`} />
                <Split className={`size-3.5 ${allow_stitches ? "text-primary" : "text-muted-foreground/40"}`} />
              </div>
            </Tooltip_Trigger>
            <Tooltip_Content>
              <div className="space-y-1">
                <p className="font-semibold">{enabled_count} of 3 enabled</p>
                <p>Comments: {allow_comments ? "✓" : "✗"}</p>
                <p>Duets: {allow_duets ? "✓" : "✗"}</p>
                <p>Stitches: {allow_stitches ? "✓" : "✗"}</p>
              </div>
            </Tooltip_Content>
          </Tooltip>
        </TooltipProvider>
      );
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

function get_privacy_badge_variant(privacy: string) {
  const value = privacy.toLowerCase();
  if (value === "public") return "success";
  if (value.includes("friend")) return "info";
  return "secondary";
}
