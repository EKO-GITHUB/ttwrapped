"use client";

import { Animated_Number } from "@/components/slideshow/Animated_Number";
import { Slide_Context, Slide_Footnote, Slide_Hero, Slide_Label } from "@/components/slideshow/Slide_Text";
import { get_skill_you_could_have_learned } from "@/components/slideshow/slides/slide_watch_time/skill_you_could_have_learned";
import { useData_store } from "@/stores/useData_store";

export function Slide_Watch_Time() {
  const stats = useData_store((state) => state.stats);
  if (!stats) return null;

  const hours = stats.watch.total_watch_time_hours;
  const whole_hours = Math.round(hours);
  const minutes = Math.round(hours * 60);
  const days = hours / 24;

  return (
    <>
      <Slide_Label>Estimated Watch Time</Slide_Label>
      <Slide_Hero unit={whole_hours === 1 ? "hour" : "hours"}>
        <Animated_Number
          value={whole_hours}
          duration={1.8}
        />
      </Slide_Hero>
      <Slide_Context>
        {days >= 7
          ? `That's ~${Math.round(days)} days of your life!`
          : days >= 1
            ? `~${Math.round(days)} full days of content`
            : "Time flies when you're scrolling"}
      </Slide_Context>
      <Slide_Footnote>{get_skill_you_could_have_learned(minutes)}</Slide_Footnote>
    </>
  );
}
