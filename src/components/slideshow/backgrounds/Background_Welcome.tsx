"use client";

import { type Canvas_Frame, useCanvasAnimation } from "@/components/slideshow/backgrounds/useCanvasAnimation";

const GRID_SIZE = 20;
const DOT_RADIUS = 1.5;
const LOOP_SECONDS = 5;

export function Background_Welcome() {
  const { canvasRef } = useCanvasAnimation(draw_dot_grid);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 size-full bg-white"
    />
  );
}

function draw_dot_grid(ctx: CanvasRenderingContext2D, frame: Readonly<Canvas_Frame>) {
  const progress = (frame.time % LOOP_SECONDS) / LOOP_SECONDS;
  const offset = -2 * GRID_SIZE + 2 * GRID_SIZE * progress;

  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, frame.width, frame.height);

  ctx.fillStyle = "black";
  for (let x = offset; x < frame.width; x += GRID_SIZE) {
    for (let y = offset; y < frame.height; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.arc(x, y, DOT_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
