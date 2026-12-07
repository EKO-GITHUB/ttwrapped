"use client";

import { RefObject, useEffect, useLayoutEffect, useState } from "react";
import { load_story_fonts } from "@/components/slideshow/pictures/picture_fonts";
import { Box } from "@/components/slideshow/pictures/picture_types";

export type Story_Layout = {
  /** Where the picture is drawn: the whole frame, or half of it when `is_sideways`. */
  frame: { w: number; h: number };
  box: Box;
  unit: number;
  /** A phone on its side: text in the half where reading starts, picture in the other. */
  is_sideways: boolean;
  /** The text needs more than the frame, for example because the browser's text size is large. */
  has_to_scroll: boolean;
};

const FONT_WAIT = 1000;
/** A picture lower than this would only be a smudge between the lines. */
const MIN_PICTURE_HEIGHT = 120;
/** Progress bar and buttons, then the edge below. */
const SIDEWAYS_MARGIN = { top: 72, bottom: 16 };

/** Measures the frame and the gap the text leaves for the picture, which gives way when the text needs more room. */
export function useStory_Layout(
  frame_ref: RefObject<HTMLElement | null>,
  text_ref: RefObject<HTMLElement | null>,
  slot_ref: RefObject<HTMLElement | null>,
  box_padding: number,
) {
  const [layout, set_layout] = useState<Story_Layout | null>(null);
  const is_sideways = layout?.is_sideways;

  useLayoutEffect(() => {
    const frame_element = frame_ref.current;
    const text_element = text_ref.current;
    const slot_element = slot_ref.current;
    if (!frame_element || !text_element || !slot_element) return;

    const measure = () => {
      const frame = frame_element.getBoundingClientRect();
      const slot = slot_element.getBoundingClientRect();
      const unit = get_story_unit(frame.width, frame.height);
      const x = box_padding * unit;
      const is_sideways = frame.width > frame.height * 1.25;
      const w = is_sideways ? frame.width / 2 : frame.width;
      const { top, bottom } = SIDEWAYS_MARGIN;
      const next: Story_Layout = {
        frame: { w, h: frame.height },
        box: is_sideways
          ? { x, y: top, w: w - x * 2, h: frame.height - top - bottom }
          : { x, y: slot.top - frame.top + text_element.scrollTop, w: w - x * 2, h: slot.height },
        unit,
        is_sideways,
        has_to_scroll: text_element.scrollHeight > text_element.clientHeight + 1,
      };
      set_layout((previous) => (previous && is_same_layout(previous, next) ? previous : next));
    };

    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [frame_element, slot_element, ...text_element.children]) observer.observe(element);
    return () => observer.disconnect();
    // Turning the phone moves the text around, so the slot is another element then.
  }, [frame_ref, text_ref, slot_ref, box_padding, is_sideways]);

  const has_room_for_picture =
    layout !== null && layout.box.h >= MIN_PICTURE_HEIGHT && (layout.is_sideways || !layout.has_to_scroll);
  return { layout, has_room_for_picture };
}

/** Text and spacing grow with the story frame: 1 on a 390 px phone. */
export function get_story_unit(width: number, height: number) {
  return Math.min(1.6, Math.max(0.86, Math.min(width / 390, height / 720)));
}

/** Waits for the story's fonts, but not longer than a moment: "late" headlines are set in the fallback font first. */
export function useHeadline_Font() {
  const [state, set_state] = useState<"waiting" | "late" | "ready">("waiting");

  useEffect(() => {
    let is_gone = false;
    const timeout = setTimeout(() => set_state((previous) => (previous === "waiting" ? "late" : previous)), FONT_WAIT);
    const handle_loaded = () => {
      if (!is_gone) set_state("ready");
    };
    load_story_fonts().then(handle_loaded, handle_loaded);
    return () => {
      is_gone = true;
      clearTimeout(timeout);
    };
  }, []);

  return state;
}

/**
 * The largest size in px at which a headline fits `width` on one line. Measured on the page and not on a canvas, because
 * some phones enlarge only the text of the page.
 */
export function fit_headline(headline: HTMLElement, width: number) {
  const { fontSize } = headline.style;
  headline.style.fontSize = "100px";
  const measured = headline.getBoundingClientRect().width;
  headline.style.fontSize = fontSize;
  return (width * 0.985 * 100) / Math.max(1, measured);
}

function is_same_layout(a: Story_Layout, b: Story_Layout) {
  return (
    a.frame.w === b.frame.w &&
    a.frame.h === b.frame.h &&
    a.box.x === b.box.x &&
    a.box.y === b.box.y &&
    a.box.h === b.box.h &&
    a.has_to_scroll === b.has_to_scroll
  );
}
