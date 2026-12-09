"use client";

import { CSSProperties, RefObject, useLayoutEffect, useState } from "react";
import { get_outline_width } from "@/components/slideshow/pictures/draw_helpers";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { get_line_heights } from "@/components/slideshow/pictures/picture_fonts";
import { Box } from "@/components/slideshow/pictures/picture_types";
import { Story_Layout } from "@/components/slideshow/useStory_Layout";
import { is_rtl } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import { Private_Sentence } from "@/stores/story/story_types";

type Bubble_Size = "large" | "small";

type Speech_Bubbles_Props = {
  ref: RefObject<HTMLDivElement | null>;
  sentences: Private_Sentence[];
  layout: Story_Layout;
  size: Bubble_Size;
  is_at_top: boolean;
  is_still: boolean;
};

const FONT_SIZES: Record<Bubble_Size, string> = {
  large: "calc(1.1875 * var(--rem) * var(--unit))",
  small: "max(0.875 * var(--rem), 0.9375 * var(--rem) * var(--unit))",
};
const COLORS = [PALETTE.yellow, PALETTE.blush];
/** The least that large bubbles leave of a picture, in px on a 390 px phone. Small ones can take all of its place. */
const MIN_ROOM = { below_bubbles: 200, above_bubbles: 110 };

/** What somebody asked to see, over the picture, which makes room for it. The text of the slide stays where it is. */
export function Speech_Bubbles({ ref, sentences, layout, size, is_at_top, is_still }: Speech_Bubbles_Props) {
  const { frame, box, unit } = layout;
  const style: CSSProperties & { "--unit": number } = {
    "--unit": unit,
    insetInlineEnd: frame.w - box.x - box.w,
    top: box.y,
    width: box.w,
    height: box.h,
    fontSize: FONT_SIZES[size],
    lineHeight: get_line_heights().text,
    color: PALETTE.ink,
  };

  return (
    <div
      role="status"
      className={cn("pointer-events-none absolute z-10 flex flex-col font-medium", !is_at_top && "justify-end")}
      style={style}
    >
      <div
        ref={ref}
        className={cn("flex flex-col gap-[1.1em]", is_at_top ? "pb-[1.4em]" : "pt-[0.8em] pb-[0.7em]")}
      >
        {sentences.map((sentence, index) => (
          <Speech_Bubble
            key={index}
            sentence={sentence}
            color={COLORS[index % COLORS.length]!}
            outline={get_outline_width(box.w)}
            is_at_end={index % 2 === 1}
            className={cn(
              !is_still && "animate-in duration-300 ease-out fill-mode-both zoom-in-0",
              index > 0 && "delay-150",
            )}
          />
        ))}
      </div>
    </div>
  );
}

function Speech_Bubble({
  sentence,
  color,
  outline,
  is_at_end,
  className,
}: {
  sentence: Private_Sentence;
  color: string;
  outline: number;
  is_at_end: boolean;
  className: string;
}) {
  return (
    <p
      className={cn(
        "relative w-fit max-w-[94%] rounded-[1.1em] px-[0.8em] py-[0.45em] text-pretty wrap-anywhere",
        is_at_end && "self-end",
        className,
      )}
      style={{
        backgroundColor: color,
        border: `${outline}px solid ${PALETTE.ink}`,
        transformOrigin: is_at_end === is_rtl() ? "left bottom" : "right bottom",
      }}
    >
      <Private_Words sentence={sentence} />
      <svg
        aria-hidden="true"
        viewBox="0 0 20 16"
        className={cn(
          "absolute top-full h-[0.8em] w-[1em] overflow-visible",
          is_at_end ? "end-[1em]" : "start-[1em]",
          is_at_end !== is_rtl() && "-scale-x-100",
        )}
      >
        <path
          d="M2 -1 L0 15 L17 -1"
          fill={color}
          stroke={PALETTE.ink}
          strokeWidth={outline}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </p>
  );
}

export function Private_Words({ sentence: { before, words, after } }: { sentence: Private_Sentence }) {
  return (
    <>
      {before}
      <strong
        dir="auto"
        className="font-extrabold"
      >
        {words}
      </strong>
      {after}
    </>
  );
}

type Bubble_Fit = { frame: string; size: Bubble_Size | "none"; height: number };

/** How large the bubbles can be, "none" when even small ones need more than the picture has, and what they leave of it. */
export function useBubble_Fit(
  bubbles_ref: RefObject<HTMLElement | null>,
  layout: Story_Layout | null,
  is_shown: boolean,
  is_at_top: boolean,
) {
  const frame = `${layout?.frame.w} ${layout?.frame.h}`;
  const [fit, set_fit] = useState<Bubble_Fit>({ frame, size: "large", height: 0 });
  if (fit.frame !== frame) set_fit({ frame, size: "large", height: 0 });

  const { size } = fit;
  const min_room = is_at_top ? MIN_ROOM.below_bubbles : MIN_ROOM.above_bubbles;
  const most = layout ? layout.box.h - (size === "large" ? min_room * layout.unit : 0) : 0;

  useLayoutEffect(() => {
    const bubbles = bubbles_ref.current;
    if (!bubbles || !is_shown) return;
    const measure = () => {
      const height = bubbles.offsetHeight;
      set_fit((previous) => {
        if (height > most) return { ...previous, size: size === "large" ? "small" : "none" };
        return previous.height === height ? previous : { ...previous, height };
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bubbles);
    return () => observer.disconnect();
  }, [bubbles_ref, most, size, is_shown]);

  return { size, room: layout && is_shown ? get_room(layout.box, fit, is_at_top) : undefined };
}

function get_room(box: Box, { size, height }: Bubble_Fit, is_at_top: boolean): Box | undefined {
  if (size === "none" || height === 0) return undefined;
  return { ...box, y: is_at_top ? box.y + height : box.y, h: Math.max(0, box.h - height) };
}
