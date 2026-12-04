"use client";

import { useMemo } from "react";
import { format_period_of } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";

/** The months the loaded export's dated activity spans ("Nov 2025 – Nov 2026"), or "" when nothing is loaded. */
export function useExport_Period() {
  const your_activity = useData_store((state) => (state.your_activity_is_valid ? state.your_activity : null));
  const comment = useData_store((state) => (state.comment_is_valid ? state.comment : null));
  const post = useData_store((state) => (state.post_is_valid ? state.post : null));

  return useMemo(() => {
    const dates: string[] = [];
    if (your_activity) {
      dates.push(
        ...your_activity["Watch History"].VideoList.map((item) => item.Date),
        ...your_activity["Like List"].ItemFavoriteList.map((item) => item.date),
        ...your_activity["Share History"].ShareHistoryList.map((item) => item.Date),
        ...your_activity.Searches.SearchList.map((item) => item.Date),
        ...your_activity["Login History"].LoginHistoryList.map((item) => item.Date),
      );
    }
    if (comment) dates.push(...comment.Comments.CommentsList.map((item) => item.date));
    if (post) dates.push(...post.Posts.VideoList.map((item) => item.Date));
    return format_period_of(dates);
  }, [your_activity, comment, post]);
}
