"use client";

import { useEffect, useRef } from "react";
import { Box, Draw_Picture, Picture_Input } from "@/components/slideshow/pictures/picture_types";

type Slide_Picture_Props = Omit<Picture_Input, "t" | "variant" | "mark_spot"> & {
  draw: Draw_Picture;
  /** Draws the finished picture at once. */
  is_still: boolean;
  is_paused: boolean;
};

const MOVE_STARTS_AT = 300;
const MOVE_LASTS = 1200;
const MAX_PIXEL_RATIO = 2;

/** The most time one animation frame may add, so a stalled or throttled tab never jumps ahead. */
export const MAX_FRAME_TIME = 100;

/** The slide's picture on a canvas behind its text. It moves once, then nothing is drawn until something changes. */
export function Slide_Picture({
  draw,
  frame,
  box,
  text_bottom,
  unit,
  stats,
  labels,
  art,
  terms,
  is_question,
  guess,
  is_still,
  is_paused,
}: Slide_Picture_Props) {
  const canvas_ref = useRef<HTMLCanvasElement>(null);
  const elapsed_ref = useRef(0);

  useEffect(() => {
    const canvas = canvas_ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const pixel_ratio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
    canvas.width = Math.round(frame.w * pixel_ratio);
    canvas.height = Math.round(frame.h * pixel_ratio);

    const mark_spot = (spot: Box) => {
      canvas.dataset.spot = JSON.stringify(spot);
    };
    const draw_frame = () => {
      const t = is_still ? 1 : Math.min(1, Math.max(0, (elapsed_ref.current - MOVE_STARTS_AT) / MOVE_LASTS));
      ctx.setTransform(pixel_ratio, 0, 0, pixel_ratio, 0, 0);
      ctx.clearRect(0, 0, frame.w, frame.h);
      draw(ctx, {
        frame,
        box,
        text_bottom,
        unit,
        stats,
        labels,
        art,
        terms,
        is_question,
        guess,
        t,
        variant: "slide",
        mark_spot,
      });
      return t;
    };

    if (draw_frame() >= 1 || is_paused) return;

    let last_timestamp: number | null = null;
    let animation_frame = requestAnimationFrame(function animate(timestamp) {
      elapsed_ref.current += last_timestamp === null ? 0 : Math.min(timestamp - last_timestamp, MAX_FRAME_TIME);
      last_timestamp = timestamp;
      if (draw_frame() < 1) animation_frame = requestAnimationFrame(animate);
    });
    return () => cancelAnimationFrame(animation_frame);
  }, [draw, frame, box, text_bottom, unit, stats, labels, art, terms, is_question, guess, is_still, is_paused]);

  return (
    <canvas
      ref={canvas_ref}
      aria-hidden="true"
      className="pointer-events-none absolute end-0 top-0"
      style={{ width: frame.w, height: frame.h }}
    />
  );
}
