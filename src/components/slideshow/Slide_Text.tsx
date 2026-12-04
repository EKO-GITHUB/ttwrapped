"use client";

import { motion } from "framer-motion";
import React from "react";
import { cn } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";

/**
 * The story's type scale. Every slide sets its text in these four sizes, on screen and in the exported images. The hero
 * scales with the story frame (`@container`), so a number takes the same share of the card at any size.
 */
export const slide_type = {
  hero: "text-[length:clamp(3.5rem,17cqw,6rem)] leading-none font-black tabular-nums",
  title: "text-4xl leading-tight font-bold text-balance",
  context: "text-2xl leading-snug text-balance",
  body: "text-lg leading-snug",
} as const;

const ENTRANCE_DURATION = 0.4;

const motion_tags = { p: motion.p, div: motion.div, li: motion.li, dl: motion.dl };

type Slide_Text_Props = {
  children: React.ReactNode;
  delay?: number;
  className?: string;
};

/** What the slide's number counts ("Videos Watched"). */
export function Slide_Label({ children, delay = 0.1, className }: Slide_Text_Props) {
  return (
    <Slide_Entrance
      delay={delay}
      className={cn("mb-3 font-medium", slide_type.body, className)}
    >
      {children}
    </Slide_Entrance>
  );
}

/** A heading for slides that lead with words instead of a number. */
export function Slide_Title({ children, delay = 0.1, className }: Slide_Text_Props) {
  return (
    <Slide_Entrance
      delay={delay}
      className={cn(slide_type.title, className)}
    >
      {children}
    </Slide_Entrance>
  );
}

/** The slide's one big number, with an optional unit set beside it (or under it when the line is full). */
export function Slide_Hero({ children, unit, delay = 0.25, className }: Slide_Text_Props & { unit?: string }) {
  return (
    <Slide_Entrance
      as="div"
      from="scale"
      delay={delay}
      className={cn("mb-4 flex flex-wrap items-baseline justify-center gap-x-3", slide_type.hero, className)}
    >
      {children}
      {unit && <span className={cn("font-bold", slide_type.context)}>{unit}</span>}
    </Slide_Entrance>
  );
}

/** The one line that gives the number its meaning: a comparison, an equivalent or a time window. */
export function Slide_Context({ children, delay = 0.6, className }: Slide_Text_Props) {
  return (
    <Slide_Entrance
      delay={delay}
      className={cn("max-w-[24ch]", slide_type.context, className)}
    >
      {children}
    </Slide_Entrance>
  );
}

/** A longer aside under the context line. */
export function Slide_Footnote({ children, delay = 0.9, className }: Slide_Text_Props) {
  return (
    <Slide_Entrance
      delay={delay}
      className={cn("mt-4 max-w-[34ch] text-balance", slide_type.body, className)}
    >
      {children}
    </Slide_Entrance>
  );
}

/** One short entrance (fade and a small rise or scale) for a slide element; none in exported images. */
export function Slide_Entrance({
  children,
  as = "p",
  from = "below",
  delay = 0,
  className,
}: Slide_Text_Props & { as?: keyof typeof motion_tags; from?: "below" | "scale" }) {
  const is_exporting = useData_store((state) => state.is_exporting);
  const Motion_Tag = motion_tags[as];

  return (
    <Motion_Tag
      className={className}
      {...(!is_exporting && get_entrance(from, delay))}
    >
      {children}
    </Motion_Tag>
  );
}

function get_entrance(from: "below" | "scale", delay: number) {
  return {
    initial: from === "scale" ? { opacity: 0, scale: 0.9 } : { opacity: 0, y: 12 },
    animate: from === "scale" ? { opacity: 1, scale: 1 } : { opacity: 1, y: 0 },
    transition: { duration: ENTRANCE_DURATION, delay, ease: "easeOut" },
  } as const;
}
