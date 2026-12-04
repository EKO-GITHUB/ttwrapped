"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect } from "react";
import { useReduced_Motion } from "@/hooks/useReduced_Motion";
import { useData_store } from "@/stores/useData_store";

export function Animated_Number({
  value,
  className,
  duration = 1.5,
  format,
}: {
  value: number;
  className?: string;
  duration?: number;
  format?: (value: number) => string;
}) {
  const is_exporting = useData_store((state) => state.is_exporting);
  const reduced_motion = useReduced_Motion();
  const show_final_value = is_exporting || reduced_motion;
  const motion_value = useMotionValue(show_final_value ? value : 0);
  const rounded = useTransform(motion_value, (latest) => {
    return format ? format(Math.round(latest)) : Math.round(latest).toLocaleString();
  });

  useEffect(() => {
    if (show_final_value) {
      motion_value.set(value);
      return;
    }

    const controls = animate(motion_value, value, {
      duration,
      ease: "easeOut",
    });

    return () => controls.stop();
  }, [motion_value, value, duration, show_final_value]);

  return <motion.span className={className}>{rounded}</motion.span>;
}
