"use client";

import { Animated_Number } from "@/components/slideshow/Animated_Number";
import { Slide_Context, Slide_Hero, Slide_Label } from "@/components/slideshow/Slide_Text";
import { useData_store } from "@/stores/useData_store";

export function Slide_Daily_Average() {
  const stats = useData_store((state) => state.stats);
  if (!stats) return null;

  return (
    <>
      <Slide_Label>Daily Average</Slide_Label>
      <Slide_Hero>
        <Animated_Number
          value={Math.round(stats.watch.videos_per_day_avg)}
          duration={1.8}
        />
      </Slide_Hero>
      <Slide_Context>videos shown per active day</Slide_Context>
    </>
  );
}
