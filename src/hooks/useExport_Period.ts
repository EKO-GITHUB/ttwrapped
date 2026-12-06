"use client";

import { useMemo } from "react";
import { format_period_of } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import type { Comment, Post, Your_Activity } from "@/types/TikTok_Data_Schema";

type Export_Period_Sections = {
  your_activity: Your_Activity | null;
  comment: Comment | null;
  post: Post | null;
};

/** The months the loaded export's dated activity spans ("Nov 2025 – Nov 2026"), or "" when nothing is loaded. */
export function useExport_Period() {
  const your_activity = useData_store((state) => (state.your_activity_is_valid ? state.your_activity : null));
  const comment = useData_store((state) => (state.comment_is_valid ? state.comment : null));
  const post = useData_store((state) => (state.post_is_valid ? state.post : null));

  return useMemo(() => get_export_period({ your_activity, comment, post }), [your_activity, comment, post]);
}

/**
 * The lists are joined with flat(), never spread into push(): a real watch history can hold hundreds of thousands of
 * videos, and spreading that many arguments overflows the call stack.
 */
export function get_export_period({ your_activity, comment, post }: Export_Period_Sections): string {
  const date_lists: string[][] = [];
  if (your_activity) {
    date_lists.push(
      your_activity["Watch History"].VideoList.map((item) => item.Date),
      your_activity["Like List"].ItemFavoriteList.map((item) => item.date),
      your_activity["Share History"].ShareHistoryList.map((item) => item.Date),
      your_activity.Searches.SearchList.map((item) => item.Date),
      your_activity["Login History"].LoginHistoryList.map((item) => item.Date),
    );
  }
  if (comment) date_lists.push(comment.Comments.CommentsList.map((item) => item.date));
  if (post) date_lists.push((post.Posts.VideoList ?? []).map((item) => item.Date));
  return format_period_of(date_lists.flat());
}
