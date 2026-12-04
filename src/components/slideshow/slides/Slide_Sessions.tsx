"use client";

import { Animated_Number } from "@/components/slideshow/Animated_Number";
import { Slide_Context, Slide_Hero, Slide_Label } from "@/components/slideshow/Slide_Text";
import { format_compact, pluralize } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";

export function Slide_Sessions() {
  const stats = useData_store((state) => state.stats);
  if (!stats) return null;

  const longest_videos = stats.watch.longest_session_videos;

  return (
    <>
      <Slide_Label>Watch Sessions</Slide_Label>
      <Slide_Hero>
        <Animated_Number
          value={stats.watch.session_count}
          duration={1.8}
          format={format_compact}
        />
      </Slide_Hero>
      <Slide_Context>
        {longest_videos > 0
          ? `Your longest: ${pluralize(longest_videos, "video", "videos")} in one sitting`
          : "Every session counts"}
      </Slide_Context>
    </>
  );
}
