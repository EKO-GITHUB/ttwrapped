"use client";

import { Video } from "lucide-react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { t, t_rich } from "@/i18n/texts";
import { format_date_time } from "@/lib/format";
import type { Live_Stream } from "@/types/App_Data_Schema";
import { live_streams_csv_columns, live_streams_table_columns } from "./Live_Streams_Table_Columns";

export default function Live_Streams_Table({ live_streams }: { live_streams: Live_Stream[] }) {
  return (
    <Subsection
      icon={Video}
      title={t("account.live_table_title")}
      count={live_streams.length}
    >
      <Data_Table
        columns={live_streams_table_columns}
        rows={live_streams}
        caption={t("account.live_table_title")}
        initial_sort={{ id: "watch_time", direction: "desc" }}
        csv={{ file_name: "tiktok_live_streams", columns: live_streams_csv_columns }}
        row_details={{
          has_details: (stream) => stream.Comments.length > 0,
          label: (stream) => t("account.live_show_comments", { date: format_date_time(stream.WatchTime) }),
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
        {t_rich("account.live_comments_title", {
          count: comments.length,
          quiet: (children) => <span className="font-normal text-muted-foreground tabular-nums">{children}</span>,
        })}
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
                <div className="text-sm text-warning-subtle-foreground italic">{t("account.live_comment_deleted")}</div>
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
              <div className="text-sm break-words text-foreground">
                <bdi>{comment.CommentContent}</bdi>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
