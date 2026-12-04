"use client";

import { useEffect, useRef } from "react";
import { EXPORT_SCALE } from "@/components/slideshow/export_slide_as_image";
import { useSlide_Motion_Paused } from "@/components/slideshow/useSlide_Motion_Paused";
import { useReduced_Motion } from "@/hooks/useReduced_Motion";
import { useData_store } from "@/stores/useData_store";

/**
 * A background that starts still (reduced motion, or a story that is paused) is drawn as it looks after this many
 * frames, so the scene is laid out, and then stays still.
 */
export const REDUCED_MOTION_FRAMES = 90;

/** Bitmaps follow the screen's pixel density up to 2×: sharp on phones without the memory cost of 3× canvases. */
const MAX_PIXEL_RATIO = 2;
const FRAMES_PER_SECOND = 60;

/** The canvas size in CSS pixels (drawing coordinates), the number of frames drawn so far and the time they represent. */
export type Canvas_Frame = { width: number; height: number; count: number; time: number };

export type Draw_Canvas_Frame = (ctx: CanvasRenderingContext2D, frame: Readonly<Canvas_Frame>) => void;

/**
 * Runs a canvas background. The canvas is sized from its own element (not the window) at the device pixel ratio, or at
 * the export scale in exported images, and `draw` works in CSS pixels. Animation stops while the story is paused or
 * hidden and resumes where it left off.
 */
export function useCanvasAnimation(draw: Draw_Canvas_Frame) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frame_ref = useRef<Canvas_Frame>({ width: 0, height: 0, count: 0, time: 0 });
  const draw_ref = useRef(draw);
  const is_moving_ref = useRef(false);

  const reduced_motion = useReduced_Motion();
  const is_paused = useSlide_Motion_Paused();
  const is_exporting = useData_store((state) => state.is_exporting);
  const is_still = reduced_motion || is_paused;

  useEffect(() => {
    draw_ref.current = draw;
  }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const pixel_ratio = is_exporting ? EXPORT_SCALE : Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

    const fit_to_element = () => {
      const frame = frame_ref.current;
      frame.width = canvas.clientWidth;
      frame.height = canvas.clientHeight;

      const bitmap_width = Math.round(frame.width * pixel_ratio);
      const bitmap_height = Math.round(frame.height * pixel_ratio);
      const has_resized = canvas.width !== bitmap_width || canvas.height !== bitmap_height;
      if (has_resized) {
        canvas.width = bitmap_width;
        canvas.height = bitmap_height;
      }
      ctx.setTransform(pixel_ratio, 0, 0, pixel_ratio, 0, 0);

      if (has_resized && !is_moving_ref.current && frame.count > 0) draw_next_frame(ctx, frame, draw_ref.current);
    };

    fit_to_element();
    const observer = new ResizeObserver(fit_to_element);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [is_exporting]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    const frame = frame_ref.current;

    if (is_still) {
      if (frame.count === 0) {
        for (let index = 0; index < REDUCED_MOTION_FRAMES; index++) draw_next_frame(ctx, frame, draw_ref.current);
      }
      return;
    }

    let animation_frame = 0;
    const animate = () => {
      draw_next_frame(ctx, frame, draw_ref.current);
      animation_frame = requestAnimationFrame(animate);
    };

    is_moving_ref.current = true;
    animation_frame = requestAnimationFrame(animate);

    return () => {
      is_moving_ref.current = false;
      cancelAnimationFrame(animation_frame);
    };
  }, [is_still]);

  return { canvasRef };
}

function draw_next_frame(ctx: CanvasRenderingContext2D, frame: Canvas_Frame, draw: Draw_Canvas_Frame) {
  frame.count++;
  frame.time = frame.count / FRAMES_PER_SECOND;
  ctx.clearRect(0, 0, frame.width, frame.height);
  draw(ctx, frame);
}
