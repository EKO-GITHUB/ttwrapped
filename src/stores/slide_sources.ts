import { Subsection_Ref } from "@/stores/schema_drift";

export type Stat_Slide_Source = { id: string; label: string; depends_on: Subsection_Ref[] };

const WATCH_HISTORY: Subsection_Ref = { section: "Your Activity", subsection: "Watch History" };
const LIKE_LIST: Subsection_Ref = { section: "Your Activity", subsection: "Like List" };
const FAVORITE_VIDEOS: Subsection_Ref = { section: "Your Activity", subsection: "Favorite Videos" };
const SHARE_HISTORY: Subsection_Ref = { section: "Your Activity", subsection: "Share History" };
const COMMENTS: Subsection_Ref = { section: "Comment", subsection: "Comments" };
const DIRECT_MESSAGES: Subsection_Ref = { section: "Direct Message", subsection: "Direct Messages" };
const POSTS: Subsection_Ref = { section: "Post", subsection: "Posts" };

/**
 * The stat slides in story order and the subsections each one reads. A slide is skipped when any of them fell back.
 * Kept apart from the slide components so the schema report server can say which slides a finding skips.
 */
export const STAT_SLIDE_SOURCES = [
  { id: "videos", label: "Videos", depends_on: [WATCH_HISTORY] },
  { id: "watch_time", label: "Watch time", depends_on: [WATCH_HISTORY] },
  { id: "sessions", label: "Sessions", depends_on: [WATCH_HISTORY] },
  { id: "daily_avg", label: "Daily average", depends_on: [WATCH_HISTORY] },
  { id: "download_size", label: "Download size", depends_on: [WATCH_HISTORY] },
  { id: "likes", label: "Likes", depends_on: [LIKE_LIST, FAVORITE_VIDEOS] },
  { id: "comments", label: "Comments", depends_on: [COMMENTS] },
  { id: "shares", label: "Shares", depends_on: [SHARE_HISTORY] },
  { id: "direct_messages", label: "Direct messages", depends_on: [DIRECT_MESSAGES] },
  {
    id: "overview",
    label: "Overview",
    depends_on: [WATCH_HISTORY, LIKE_LIST, FAVORITE_VIDEOS, SHARE_HISTORY, COMMENTS, POSTS],
  },
] as const satisfies readonly Stat_Slide_Source[];

export type Stat_Slide_Id = (typeof STAT_SLIDE_SOURCES)[number]["id"];

/** Every subsection a stat slide reads (with repeats). */
export const STAT_SLIDE_SUBSECTIONS = STAT_SLIDE_SOURCES.flatMap<Subsection_Ref>((slide) => slide.depends_on);
