"use client";

import { Animated_Number } from "@/components/slideshow/Animated_Number";
import { Slide_Context, Slide_Hero, Slide_Label } from "@/components/slideshow/Slide_Text";
import { format_compact } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";

export function Slide_Videos() {
  const stats = useData_store((state) => state.stats);
  if (!stats) return null;

  const watch_count = stats.watch.total_videos;

  return (
    <>
      <Slide_Label>Videos Watched</Slide_Label>
      <Slide_Hero>
        <Animated_Number
          value={watch_count}
          duration={1.8}
          format={format_compact}
        />
      </Slide_Hero>
      <Slide_Context>{watch_count > 1000 ? "That's a lot of scrolling!" : "Every swipe counts"}</Slide_Context>
    </>
  );
}
