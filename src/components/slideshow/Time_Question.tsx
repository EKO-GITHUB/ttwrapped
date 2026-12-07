"use client";

import { RefObject, useEffect, useRef, useState } from "react";
import { Slide_Picture } from "@/components/slideshow/Slide_Picture";
import { Slide_Text_Layer, Slide_Words, Spaced_Slot } from "@/components/slideshow/Story_Slide";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { SLIDE_REGISTRY } from "@/components/slideshow/slide_registry";
import { useStory_Layout } from "@/components/slideshow/useStory_Layout";
import { cn } from "@/lib/utils";
import { get_time_question } from "@/stores/story/slide_copy";
import { Story_Stats, Time_Guess } from "@/stores/story/story_types";

type Time_Question_Props = {
  options: number[];
  stats: Story_Stats;
  frame_ref: RefObject<HTMLDivElement | null>;
  on_answer: (guess: Time_Guess) => void;
};

/** Someone tapping quickly through the story would otherwise answer by accident. */
const IGNORE_TAPS_FOR = 600;
const NO_LABELS: string[] = [];
const { draw, box_padding } = SLIDE_REGISTRY.time;

const focus_class =
  "pointer-events-auto cursor-pointer rounded-full outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-current";

/** The story's only question, asked before the answer is anywhere on the page. It waits as long as the person likes. */
export function Time_Question({ options, stats, frame_ref, on_answer }: Time_Question_Props) {
  const text_ref = useRef<HTMLDivElement>(null);
  const slot_ref = useRef<HTMLDivElement>(null);
  const [takes_taps, set_takes_taps] = useState(false);
  const { layout, has_room_for_picture } = useStory_Layout(frame_ref, text_ref, slot_ref, box_padding);
  const is_sideways = layout?.is_sideways ?? false;
  const { kicker, question, skip, format_option } = get_time_question();

  useEffect(() => {
    const timeout = setTimeout(() => set_takes_taps(true), IGNORE_TAPS_FOR);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <>
      {layout && has_room_for_picture && !is_sideways && (
        <Slide_Picture
          draw={draw}
          frame={layout.frame}
          box={layout.box}
          unit={layout.unit}
          stats={stats}
          labels={NO_LABELS}
          is_question
          is_still
          is_paused
        />
      )}
      <Slide_Text_Layer
        ref={text_ref}
        layout={layout}
        rows="minmax(0, 1fr) auto"
        color={PALETTE.ink}
      >
        <Spaced_Slot is_above_text>
          <div
            ref={slot_ref}
            className="min-h-0"
          />
        </Spaced_Slot>
        <div
          className={cn(
            "grid gap-3",
            is_sideways && "grid-cols-2 items-center gap-8",
            !takes_taps && "*:pointer-events-none",
          )}
        >
          <div>
            <p>{kicker}</p>
            <h2
              className="leading-tight font-extrabold text-balance"
              style={{ fontSize: "calc(1.75 * var(--rem) * var(--unit))" }}
            >
              <Slide_Words text={question} />
            </h2>
          </div>
          <div className={cn("grid gap-2", !takes_taps && "*:pointer-events-none")}>
            {options.map((minutes) => (
              <button
                key={minutes}
                type="button"
                onClick={() => on_answer(minutes)}
                className={cn("min-h-12 w-full border-3 px-4 font-bold", focus_class)}
                style={{ backgroundColor: PALETTE.paper, borderColor: PALETTE.ink }}
              >
                {format_option(minutes)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => on_answer("shown")}
              className={cn(
                "min-h-11 justify-self-center px-4 font-semibold underline underline-offset-4",
                focus_class,
              )}
            >
              {skip}
            </button>
          </div>
        </div>
      </Slide_Text_Layer>
    </>
  );
}
