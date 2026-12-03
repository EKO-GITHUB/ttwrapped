import { Background_Comments } from "@/components/slideshow/backgrounds/Background_Comments";
import { Background_Complete } from "@/components/slideshow/backgrounds/Background_Complete";
import { Background_Daily_Avg } from "@/components/slideshow/backgrounds/Background_Daily_Avg";
import { Background_Direct_Messages } from "@/components/slideshow/backgrounds/Background_Direct_Messages";
import { Background_Download_Size } from "@/components/slideshow/backgrounds/Background_Download_Size";
import { Background_Likes } from "@/components/slideshow/backgrounds/Background_Likes";
import { Background_Overview } from "@/components/slideshow/backgrounds/Background_Overview";
import { Background_Sessions } from "@/components/slideshow/backgrounds/Background_Sessions";
import { Background_Shares } from "@/components/slideshow/backgrounds/Background_Shares";
import { Background_Videos } from "@/components/slideshow/backgrounds/Background_Videos";
import { Background_Watch_Time } from "@/components/slideshow/backgrounds/Background_Watch_Time";
import { Background_Welcome } from "@/components/slideshow/backgrounds/Background_Welcome";
import { Slide_Comments } from "@/components/slideshow/slides/Slide_Comments";
import { Slide_Complete } from "@/components/slideshow/slides/Slide_Complete";
import { Slide_Daily_Average } from "@/components/slideshow/slides/Slide_Daily_Average";
import { Slide_Direct_Messages } from "@/components/slideshow/slides/Slide_Direct_Messages";
import { Slide_Likes } from "@/components/slideshow/slides/Slide_Likes";
import { Slide_Sessions } from "@/components/slideshow/slides/Slide_Sessions";
import { Slide_Shares } from "@/components/slideshow/slides/Slide_Shares";
import { Slide_Videos } from "@/components/slideshow/slides/Slide_Videos";
import { Slide_Welcome } from "@/components/slideshow/slides/Slide_Welcome";
import { Slide_Download_Size } from "@/components/slideshow/slides/slide_download_size/Slide_Download_Size";
import { Slide_Overview } from "@/components/slideshow/slides/slide_overview/Slide_Overview";
import { Slide_Watch_Time } from "@/components/slideshow/slides/slide_watch_time/Slide_Watch_Time";
import { Schema_Issue, Subsection_Ref, did_subsection_fall_back } from "@/stores/schema_drift";
import { Slide } from "@/stores/types";
import React from "react";

type Stat_Slide_Definition = {
  id: string;
  background: React.ComponentType;
  content: React.ComponentType;
  depends_on: Subsection_Ref[];
};

const WATCH_HISTORY: Subsection_Ref = { section: "Your Activity", subsection: "Watch History" };
const LIKE_LIST: Subsection_Ref = { section: "Your Activity", subsection: "Like List" };
const FAVORITE_VIDEOS: Subsection_Ref = { section: "Your Activity", subsection: "Favorite Videos" };
const SHARE_HISTORY: Subsection_Ref = { section: "Your Activity", subsection: "Share History" };
const COMMENTS: Subsection_Ref = { section: "Comment", subsection: "Comments" };
const DIRECT_MESSAGES: Subsection_Ref = { section: "Direct Message", subsection: "Direct Messages" };
const PROFILE_INFO: Subsection_Ref = { section: "Profile", subsection: "Profile Info" };
const POSTS: Subsection_Ref = { section: "Post", subsection: "Posts" };

const STAT_SLIDES: Stat_Slide_Definition[] = [
  { id: "videos", background: Background_Videos, content: Slide_Videos, depends_on: [WATCH_HISTORY] },
  { id: "watch_time", background: Background_Watch_Time, content: Slide_Watch_Time, depends_on: [WATCH_HISTORY] },
  { id: "sessions", background: Background_Sessions, content: Slide_Sessions, depends_on: [WATCH_HISTORY] },
  { id: "daily_avg", background: Background_Daily_Avg, content: Slide_Daily_Average, depends_on: [WATCH_HISTORY] },
  {
    id: "download_size",
    background: Background_Download_Size,
    content: Slide_Download_Size,
    depends_on: [WATCH_HISTORY],
  },
  { id: "likes", background: Background_Likes, content: Slide_Likes, depends_on: [LIKE_LIST, FAVORITE_VIDEOS] },
  { id: "comments", background: Background_Comments, content: Slide_Comments, depends_on: [COMMENTS] },
  { id: "shares", background: Background_Shares, content: Slide_Shares, depends_on: [SHARE_HISTORY] },
  {
    id: "direct_messages",
    background: Background_Direct_Messages,
    content: Slide_Direct_Messages,
    depends_on: [DIRECT_MESSAGES],
  },
  {
    id: "overview",
    background: Background_Overview,
    content: Slide_Overview,
    depends_on: [WATCH_HISTORY, LIKE_LIST, FAVORITE_VIDEOS, SHARE_HISTORY, COMMENTS, PROFILE_INFO, POSTS],
  },
];

/** Skips every stat slide whose source data fell back. Returns no slides when no stat slide is left. */
export function generate_slides(schema_issues: Schema_Issue[]): Slide[] {
  const stat_slides = STAT_SLIDES.filter((slide) =>
    slide.depends_on.every((ref) => !did_subsection_fall_back(schema_issues, ref)),
  );

  if (stat_slides.length === 0) return [];

  return [
    create_slide("welcome", Background_Welcome, Slide_Welcome),
    ...stat_slides.map((slide) => create_slide(slide.id, slide.background, slide.content)),
    create_slide("complete", Background_Complete, Slide_Complete),
  ];
}

function create_slide(id: string, background: React.ComponentType, content: React.ComponentType): Slide {
  return { id, background: React.createElement(background), content: React.createElement(content) };
}
