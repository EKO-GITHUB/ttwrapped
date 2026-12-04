"use client";

import { type AnimationPlaybackControls, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useSlide_Motion_Paused } from "@/components/slideshow/useSlide_Motion_Paused";
import { useReduced_Motion } from "@/hooks/useReduced_Motion";
import { format_count } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";

/**
 * Counts up to `value`. Digits are tabular and an invisible copy of the final value reserves its width from the start,
 * so the number never shifts sideways while it counts. Pausing the story holds the count; reduced motion, exported
 * images and a slide opened while paused show the final value at once.
 */
export function Animated_Number({
  value,
  className,
  duration = 1.5,
  format = format_count,
}: {
  value: number;
  className?: string;
  duration?: number;
  format?: (value: number) => string;
}) {
  const is_exporting = useData_store((state) => state.is_exporting);
  const reduced_motion = useReduced_Motion();
  const is_paused = useSlide_Motion_Paused();
  const [opened_paused] = useState(is_paused);
  const show_final_value = is_exporting || reduced_motion || opened_paused;

  const motion_value = useMotionValue(show_final_value ? value : 0);
  const rounded = useTransform(motion_value, (latest) => format(Math.round(latest)));
  const controls_ref = useRef<AnimationPlaybackControls | null>(null);

  useEffect(() => {
    if (show_final_value) {
      motion_value.set(value);
      return;
    }

    const controls = animate(motion_value, value, {
      duration,
      ease: "easeOut",
      onComplete: () => {
        controls_ref.current = null;
      },
    });
    controls_ref.current = controls;

    return () => {
      controls.stop();
      controls_ref.current = null;
    };
  }, [motion_value, value, duration, show_final_value]);

  useEffect(() => {
    if (is_paused) {
      controls_ref.current?.pause();
    } else {
      controls_ref.current?.play();
    }
  }, [is_paused]);

  return (
    <span className={cn("inline-grid justify-items-end tabular-nums", className)}>
      <span
        aria-hidden="true"
        className="invisible col-start-1 row-start-1"
      >
        {format(value)}
      </span>
      <motion.span className="col-start-1 row-start-1">{rounded}</motion.span>
    </span>
  );
}
