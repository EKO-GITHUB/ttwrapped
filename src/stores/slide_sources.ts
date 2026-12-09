import { Subsection_Ref } from "@/stores/schema_drift";

export type Stat_Slide_Source = {
  id: string;
  label: string;
  /** The slide is skipped when any of these is lost. */
  needs: readonly Subsection_Ref[];
  /** The slide is skipped when all of these are lost. */
  needs_one_of?: readonly Subsection_Ref[];
  /** Losing one of these only changes or leaves out a detail. */
  uses?: readonly Subsection_Ref[];
};

const WATCH_HISTORY: Subsection_Ref = { section: "Your Activity", subsection: "Watch History" };
const LIKE_LIST: Subsection_Ref = { section: "Your Activity", subsection: "Like List" };
const FAVORITE_VIDEOS: Subsection_Ref = { section: "Your Activity", subsection: "Favorite Videos" };
const SHARE_HISTORY: Subsection_Ref = { section: "Your Activity", subsection: "Share History" };
const SEARCHES: Subsection_Ref = { section: "Your Activity", subsection: "Searches" };
const COMMENTS: Subsection_Ref = { section: "Comment", subsection: "Comments" };
const DIRECT_MESSAGES: Subsection_Ref = { section: "Direct Message", subsection: "Direct Messages" };
const POSTS: Subsection_Ref = { section: "Post", subsection: "Posts" };
const PROFILE_INFO: Subsection_Ref = { section: "Profile", subsection: "Profile Info" };

/**
 * The stat slides in story order and the subsections each one reads. What a small file lacks is decided in
 * generate_slides instead, because format reports use this list to say what a format change costs. Kept apart from the
 * slide components for the same reason.
 */
export const STAT_SLIDE_SOURCES = [
  { id: "feed", label: "Feed", needs: [WATCH_HISTORY] },
  { id: "age", label: "Video age", needs: [WATCH_HISTORY] },
  { id: "time", label: "Time", needs: [WATCH_HISTORY] },
  { id: "hours", label: "Hours", needs: [WATCH_HISTORY] },
  { id: "days", label: "Days", needs: [WATCH_HISTORY] },
  { id: "day", label: "Busiest day", needs: [WATCH_HISTORY] },
  { id: "likes", label: "Likes", needs: [LIKE_LIST], uses: [WATCH_HISTORY] },
  { id: "again", label: "Comeback", needs: [WATCH_HISTORY], needs_one_of: [LIKE_LIST, FAVORITE_VIDEOS] },
  { id: "comments", label: "Comments", needs: [COMMENTS], uses: [WATCH_HISTORY] },
  { id: "searches", label: "Searches", needs: [SEARCHES], uses: [WATCH_HISTORY] },
  { id: "chats", label: "Chats", needs: [DIRECT_MESSAGES], uses: [PROFILE_INFO, WATCH_HISTORY, SHARE_HISTORY] },
  { id: "crowd", label: "You and others", needs: [WATCH_HISTORY] },
  {
    id: "character",
    label: "Scroll animal",
    needs: [],
    needs_one_of: [
      WATCH_HISTORY,
      LIKE_LIST,
      FAVORITE_VIDEOS,
      COMMENTS,
      SHARE_HISTORY,
      SEARCHES,
      POSTS,
      DIRECT_MESSAGES,
    ],
  },
  {
    id: "title",
    label: "TikTok personality",
    needs: [WATCH_HISTORY],
    uses: [LIKE_LIST, FAVORITE_VIDEOS, COMMENTS, SHARE_HISTORY, SEARCHES, POSTS, DIRECT_MESSAGES],
  },
] as const satisfies readonly Stat_Slide_Source[];

export type Stat_Slide_Id = (typeof STAT_SLIDE_SOURCES)[number]["id"];
export type Slide_Id = "cover" | Stat_Slide_Id;

/** Every subsection a stat slide can't do without (with repeats). */
export const STAT_SLIDE_SUBSECTIONS = STAT_SLIDE_SOURCES.flatMap<Subsection_Ref>((slide: Stat_Slide_Source) => [
  ...slide.needs,
  ...(slide.needs_one_of ?? []),
]);

export function is_slide_lost(slide: Stat_Slide_Source, is_lost: (ref: Subsection_Ref) => boolean): boolean {
  return slide.needs.some(is_lost) || (slide.needs_one_of?.every(is_lost) ?? false);
}
