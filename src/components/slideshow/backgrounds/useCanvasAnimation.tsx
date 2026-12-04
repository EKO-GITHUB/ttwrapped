"use client";

import { useEffect, useRef } from "react";
import { useReduced_Motion } from "@/hooks/useReduced_Motion";

/** With reduced motion a background is drawn once, as it looks after this many frames, and then stays still. */
export const REDUCED_MOTION_FRAMES = 90;

export function useCanvasAnimation(draw: (ctx: CanvasRenderingContext2D, frameCount: number, time: number) => void) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const reduced_motion = useReduced_Motion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      if (reduced_motion) draw(ctx, frameCountRef.current, timeRef.current);
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const animate = () => {
      frameCountRef.current++;
      timeRef.current += 0.016;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      draw(ctx, frameCountRef.current, timeRef.current);

      if (!reduced_motion) animationFrameRef.current = requestAnimationFrame(animate);
    };

    if (reduced_motion) {
      for (let frame = 0; frame < REDUCED_MOTION_FRAMES; frame++) animate();
    } else {
      animate();
    }

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [draw, reduced_motion]);

  return { canvasRef, frameCountRef, timeRef };
}
