import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";

export type Live_Stream_Row = {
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

export const live_streams_table_columns: Data_Table_Column<Live_Stream_Row>[] = [
  {
    id: "watch_time",
    header: "Watch Date & Time",
    cell: (row) => <Date_Cell date={row.WatchTime} />,
    sort_value: (row) => date_sort_value(row.WatchTime),
  },
  {
    id: "comments",
    header: "Comments",
    sort_value: (row) => row.Comments.length,
    cell: (row) => {
      const comments_count = row.Comments.length;

      let badge_color = "bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300";
      if (comments_count >= 11) {
        badge_color = "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300";
      } else if (comments_count >= 6) {
        badge_color = "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300";
      } else if (comments_count >= 1) {
        badge_color = "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300";
      }

      return (
        <span className={`inline-block rounded px-2 py-1 text-xs font-medium ${badge_color}`}>
          {comments_count} {comments_count === 1 ? "comment" : "comments"}
        </span>
      );
    },
  },
];
