"use client";

import { Video } from "lucide-react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { type Live_Stream_Row, live_streams_table_columns } from "./Live_Streams_Table_Columns";

export default function Live_Streams_Table({ live_streams }: { live_streams: Live_Stream_Row[] }) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
          <Video className="h-5 w-5" />
          Live Streams Watched
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">({live_streams.length})</span>
        </h4>
      </div>

      <Data_Table
        columns={live_streams_table_columns}
        rows={live_streams}
        caption="Live streams watched"
        initial_sort={{ id: "watch_time", direction: "desc" }}
        summary={`(${live_streams.length} total)`}
        row_details={{
          has_details: (stream) => stream.Comments.length > 0,
          label: (stream) => `Comments on the stream watched ${stream.WatchTime}`,
          render: (stream) => <Stream_Comments comments={stream.Comments} />,
        }}
      />
    </div>
  );
}

function Stream_Comments({ comments }: { comments: Live_Stream_Row["Comments"] }) {
  return (
    <div className="space-y-2">
      <h5 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Comments ({comments.length})</h5>
      <div className="space-y-3">
        {comments.map((comment, index) => {
          const is_deleted =
            comment.CommentTime === "1969-12-31 23:59:59" && comment.CommentContent === "" && comment.RawTime === -1;

          if (is_deleted) {
            return (
              <div
                key={index}
                className="rounded-lg border border-orange-200 bg-orange-50 p-3 dark:border-orange-800/50 dark:bg-orange-900/20"
              >
                <div className="text-sm text-orange-800 italic dark:text-orange-200">
                  Comment / Live View deleted. TikTok preserves this entry as a placeholder in your data export
                </div>
              </div>
            );
          }

          return (
            <div
              key={index}
              className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
            >
              <div className="mb-1 text-xs text-gray-500 dark:text-gray-400">
                {new Date(comment.CommentTime).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
              <div className="text-sm text-gray-900 dark:text-gray-100">{comment.CommentContent}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
