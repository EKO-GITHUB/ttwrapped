import React from "react";
import { Background_Comments } from "@/components/slideshow/backgrounds/Background_Comments";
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
import { Schema_Issue, did_subsection_fall_back } from "@/stores/schema_drift";
import { STAT_SLIDE_SOURCES, Stat_Slide_Id } from "@/stores/slide_sources";
import { Slide } from "@/stores/types";

const SLIDE_COMPONENTS: Record<Stat_Slide_Id, { background: React.ComponentType; content: React.ComponentType }> = {
  videos: { background: Background_Videos, content: Slide_Videos },
  watch_time: { background: Background_Watch_Time, content: Slide_Watch_Time },
  sessions: { background: Background_Sessions, content: Slide_Sessions },
  daily_avg: { background: Background_Daily_Avg, content: Slide_Daily_Average },
  download_size: { background: Background_Download_Size, content: Slide_Download_Size },
  likes: { background: Background_Likes, content: Slide_Likes },
  comments: { background: Background_Comments, content: Slide_Comments },
  shares: { background: Background_Shares, content: Slide_Shares },
  direct_messages: { background: Background_Direct_Messages, content: Slide_Direct_Messages },
  overview: { background: Background_Overview, content: Slide_Overview },
};

/**
 * Skips every stat slide whose source data fell back. Returns no slides when no stat slide is left. The story ends on
 * its last stat slide (normally Overview, the recap); the completion view then hands off to the dashboard.
 */
export function generate_slides(schema_issues: Schema_Issue[]): Slide[] {
  const stat_slides = STAT_SLIDE_SOURCES.filter((slide) =>
    slide.depends_on.every((ref) => !did_subsection_fall_back(schema_issues, ref)),
  );

  if (stat_slides.length === 0) return [];

  return [
    create_slide("welcome", Background_Welcome, Slide_Welcome),
    ...stat_slides.map((slide) => {
      const { background, content } = SLIDE_COMPONENTS[slide.id];
      return create_slide(slide.id, background, content);
    }),
  ];
}

function create_slide(id: string, background: React.ComponentType, content: React.ComponentType): Slide {
  return { id, background: React.createElement(background), content: React.createElement(content) };
}
