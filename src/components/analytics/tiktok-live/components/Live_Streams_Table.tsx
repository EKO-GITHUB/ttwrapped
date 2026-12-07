"use client";

import { Video } from "lucide-react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { format_count, format_date_time } from "@/lib/format";
import type { Live_Stream } from "@/types/App_Data_Schema";
import { live_streams_csv_columns, live_streams_table_columns } from "./Live_Streams_Table_Columns";

export default function Live_Streams_Table({ live_streams }: { live_streams: Live_Stream[] }) {
  return (
    <Subsection
      icon={Video}
      title="LIVE streams watched"
      count={live_streams.length}
    >
      <Data_Table
        columns={live_streams_table_columns}
        rows={live_streams}
        caption="LIVE streams watched"
        initial_sort={{ id: "watch_time", direction: "desc" }}
        csv={{ file_name: "tiktok_live_streams", columns: live_streams_csv_columns }}
        row_details={{
          has_details: (stream) => stream.Comments.length > 0,
          label: (stream) => `Comments on the stream watched ${format_date_time(stream.WatchTime)}`,
          render: (stream) => <Stream_Comments comments={stream.Comments} />,
        }}
      />
    </Subsection>
  );
}

function Stream_Comments({ comments }: { comments: Live_Stream["Comments"] }) {
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold text-foreground">
        Comments{" "}
        <span className="font-normal text-muted-foreground tabular-nums">({format_count(comments.length)})</span>
      </h4>
      <div className="space-y-3">
        {comments.map((comment, index) => {
          const is_deleted =
            comment.CommentTime === "1969-12-31 23:59:59" && comment.CommentContent === "" && comment.RawTime === -1;

          if (is_deleted) {
            return (
              <div
                key={index}
                className="rounded-lg bg-warning-subtle p-3"
              >
                <div className="text-sm text-warning-subtle-foreground italic">
                  Comment / Live View deleted. TikTok preserves this entry as a placeholder in your data export
                </div>
              </div>
            );
          }

          return (
            <div
              key={index}
              className="rounded-lg border border-border bg-card p-3"
            >
              <div className="mb-1 text-xs text-muted-foreground tabular-nums">
                {format_date_time(comment.CommentTime)}
              </div>
              <div className="text-sm break-words text-foreground">{comment.CommentContent}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
