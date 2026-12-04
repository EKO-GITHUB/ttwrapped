"use client";

import { Animated_Number } from "@/components/slideshow/Animated_Number";
import { Slide_Context, Slide_Hero, Slide_Label } from "@/components/slideshow/Slide_Text";
import { format_compact } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";

export function Slide_Shares() {
  const stats = useData_store((state) => state.stats);
  if (!stats) return null;

  const share_count = stats.share_count;

  return (
    <>
      <Slide_Label>Videos Shared</Slide_Label>
      <Slide_Hero>
        <Animated_Number
          value={share_count}
          duration={1.8}
          format={format_compact}
        />
      </Slide_Hero>
      <Slide_Context>{share_count > 50 ? "Sharing is caring!" : "Keeping the good stuff to yourself"}</Slide_Context>
    </>
  );
}
