import { useMemo } from "react";
import Stat_Grid, { Stat_List, Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import {
  format_count,
  format_date,
  format_decimal,
  format_month,
  format_period_of,
  format_relative,
  pluralize,
  to_date,
} from "@/lib/format";

type Live_Stream_With_ID = {
  stream_id: string;
  WatchTime: string;
  Link: string;
  Comments: Array<{
    CommentTime: string;
    CommentContent: string;
    RawTime: number;
  }>;
  Questions: unknown;
};

export default function Analytics_Section({ live_streams }: { live_streams: Live_Stream_With_ID[] }) {
  const analytics = useMemo(() => {
    const total_streams = live_streams.length;
    const total_comments = get_total_comments(live_streams);
    const streams_this_year = get_streams_this_year(live_streams);
    const streams_this_month = get_streams_this_month(live_streams);
    const most_recent = get_most_recent_stream(live_streams);
    const avg_comments_per_stream = get_avg_comments_per_stream(live_streams);
    const streams_by_month = group_streams_by_month(live_streams);
    const peak_month = get_peak_month(streams_by_month);
    const with_comments = get_streams_with_comments(live_streams);

    return {
      total_streams,
      total_comments,
      streams_this_year,
      streams_this_month,
      most_recent,
      avg_comments_per_stream,
      peak_month,
      with_comments,
    };
  }, [live_streams]);

  return (
    <div className="grid gap-4">
      <Stat_Grid period={format_period_of(live_streams.map((stream) => stream.WatchTime))}>
        <Stat_Tile
          size="lg"
          label="Streams watched"
          value={analytics.total_streams}
          detail={`${format_count(analytics.streams_this_year)} this year · ${format_count(analytics.streams_this_month)} this month`}
        />
        <Stat_Tile
          size="lg"
          label="Comments posted"
          value={analytics.total_comments}
          detail={`${format_decimal(analytics.avg_comments_per_stream)} per stream on average`}
        />
        <Stat_Tile
          size="lg"
          label="Peak month"
          value={analytics.peak_month.month}
          detail={pluralize(analytics.peak_month.count, "stream", "streams")}
        />
        <Stat_Tile
          size="lg"
          label="Most recent"
          value={analytics.most_recent ? format_date(analytics.most_recent) : "None"}
          detail={analytics.most_recent ? format_relative(analytics.most_recent) : undefined}
        />
      </Stat_Grid>

      <Stat_List
        items={[
          {
            label: "Streams you commented on",
            value: `${analytics.with_comments.percentage}%`,
            detail: pluralize(analytics.with_comments.count, "stream", "streams"),
          },
        ]}
      />
    </div>
  );
}

function get_total_comments(live_streams: Live_Stream_With_ID[]) {
  return live_streams.reduce((total, stream) => total + stream.Comments.length, 0);
}

function get_streams_this_year(live_streams: Live_Stream_With_ID[]) {
  const current_year = new Date().getFullYear();
  return live_streams.filter((s) => new Date(s.WatchTime).getFullYear() === current_year).length;
}

function get_streams_this_month(live_streams: Live_Stream_With_ID[]) {
  const now = new Date();
  const current_year = now.getFullYear();
  const current_month = now.getMonth();
  return live_streams.filter((s) => {
    const date = new Date(s.WatchTime);
    return date.getFullYear() === current_year && date.getMonth() === current_month;
  }).length;
}

function get_most_recent_stream(live_streams: Live_Stream_With_ID[]) {
  let most_recent: Date | null = null;
  for (const stream of live_streams) {
    const date = to_date(stream.WatchTime);
    if (date && (!most_recent || date > most_recent)) most_recent = date;
  }
  return most_recent;
}

function get_avg_comments_per_stream(live_streams: Live_Stream_With_ID[]) {
  if (live_streams.length === 0) return 0;
  return get_total_comments(live_streams) / live_streams.length;
}

function group_streams_by_month(live_streams: Live_Stream_With_ID[]) {
  const streams_by_month = new Map<string, number>();
  live_streams.forEach((s) => {
    const date = new Date(s.WatchTime);
    const month_key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    streams_by_month.set(month_key, (streams_by_month.get(month_key) || 0) + 1);
  });
  return streams_by_month;
}

function get_peak_month(streams_by_month: Map<string, number>) {
  if (streams_by_month.size === 0) return { month: "None", count: 0 };

  let most_active = { month: "", count: 0 };
  streams_by_month.forEach((count, month_key) => {
    if (count > most_active.count) {
      most_active = { month: month_key, count };
    }
  });

  const [year = "", month = ""] = most_active.month.split("-");
  return { month: format_month(new Date(parseInt(year), parseInt(month) - 1)), count: most_active.count };
}

function get_streams_with_comments(live_streams: Live_Stream_With_ID[]) {
  const count = live_streams.filter((stream) => stream.Comments.length > 0).length;
  const percentage = live_streams.length > 0 ? Math.round((count / live_streams.length) * 100) : 0;
  return { count, percentage };
}
