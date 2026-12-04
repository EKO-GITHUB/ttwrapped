"use client";

import { useRef } from "react";
import { type Canvas_Frame, useCanvasAnimation } from "@/components/slideshow/backgrounds/useCanvasAnimation";
import { useData_store } from "@/stores/useData_store";

/**
 * Bubbles fade out before they reach the progress bar and buttons at the top or the hint line at the bottom. These are
 * CSS pixels, the canvas's drawing coordinates at any pixel ratio.
 */
const CHROME_TOP = 96;
const CHROME_BOTTOM = 64;
const CHROME_FADE = 48;
const TAIL_SIZE = 12;
const BUBBLE_COUNT = 12;
const BUBBLE_RADIUS = 15;

const BUBBLE_COLORS = [
  "#FF6B9D",
  "#C44569",
  "#4ECDC4",
  "#45B7D1",
  "#FFA07A",
  "#98D8C8",
  "#B8E994",
  "#A29BFE",
  "#FD79A8",
  "#74B9FF",
] as const;

type Speech_Bubble = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  opacity: number;
  color: string;
  has_dots: boolean;
  line_count: number;
  dot_animation_phase: number;
  tail_direction: "left" | "right";
  lifetime: number;
  max_lifetime: number;
  pulse_phase: number;
};

export function Background_Comments() {
  const bubbles_ref = useRef<Speech_Bubble[]>([]);
  const is_exporting = useData_store((state) => state.is_exporting);

  const draw = (ctx: CanvasRenderingContext2D, frame: Readonly<Canvas_Frame>) => {
    const bubbles = bubbles_ref.current;

    if (bubbles.length === 0) {
      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const bubble = create_speech_bubble(frame);
        if (is_exporting) {
          bubble.lifetime = Math.floor(Math.random() * 150);
          bubble.y = Math.random() * frame.height;
        }
        bubbles.push(bubble);
      }
    }

    for (const bubble of bubbles) {
      update_bubble(bubble, frame);
      draw_speech_bubble(ctx, bubble, frame);
    }
  };

  const { canvasRef } = useCanvasAnimation(draw);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 size-full bg-[linear-gradient(to_bottom_right,#831843,#581c87,#312e81)]"
    />
  );
}

function create_speech_bubble(frame: Readonly<Canvas_Frame>): Speech_Bubble {
  const spawn_from_bottom = Math.random() > 0.5;

  return {
    x: Math.random() * frame.width,
    y: spawn_from_bottom ? frame.height + 50 : -50,
    vx: (Math.random() - 0.5) * 0.5,
    vy: spawn_from_bottom ? -(Math.random() * 1.5 + 0.1) : Math.random() * 1.5 + 0.1,
    width: 60 + Math.random() * 80,
    height: 40 + Math.random() * 40,
    opacity: 0.35 + Math.random() * 0.25,
    color: BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)] ?? BUBBLE_COLORS[0],
    has_dots: Math.random() > 0.4,
    line_count: 2 + Math.floor(Math.random() * 2),
    dot_animation_phase: Math.random() * Math.PI * 2,
    tail_direction: Math.random() > 0.5 ? "left" : "right",
    lifetime: 0,
    max_lifetime: 300 + Math.random() * 200,
    pulse_phase: Math.random() * Math.PI * 2,
  };
}

function update_bubble(bubble: Speech_Bubble, frame: Readonly<Canvas_Frame>) {
  bubble.x += bubble.vx;
  bubble.y += bubble.vy;
  bubble.lifetime += 1;

  if (bubble.x < -bubble.width) bubble.x = frame.width + bubble.width;
  if (bubble.x > frame.width + bubble.width) bubble.x = -bubble.width;

  if (bubble.lifetime >= bubble.max_lifetime || bubble.y < -bubble.height - 50 || bubble.y > frame.height + 50) {
    Object.assign(bubble, create_speech_bubble(frame));
  }
}

function draw_speech_bubble(ctx: CanvasRenderingContext2D, bubble: Speech_Bubble, frame: Readonly<Canvas_Frame>) {
  ctx.save();

  const lifetime_progress = bubble.lifetime / bubble.max_lifetime;
  let current_opacity = bubble.opacity;

  if (lifetime_progress < 0.1) {
    current_opacity *= lifetime_progress / 0.1;
  } else if (lifetime_progress > 0.9) {
    current_opacity *= (1 - lifetime_progress) / 0.1;
  }

  const pulse = Math.sin(frame.count * 0.03 + bubble.pulse_phase) * 0.05 + 0.95;
  const current_width = bubble.width * pulse;
  const current_height = bubble.height * pulse;

  ctx.globalAlpha = current_opacity * get_chrome_fade(bubble.y, current_height, frame.height);

  const x = bubble.x - current_width / 2;
  const y = bubble.y - current_height / 2;

  ctx.fillStyle = bubble.color;
  ctx.beginPath();
  ctx.moveTo(x + BUBBLE_RADIUS, y);
  ctx.lineTo(x + current_width - BUBBLE_RADIUS, y);
  ctx.quadraticCurveTo(x + current_width, y, x + current_width, y + BUBBLE_RADIUS);
  ctx.lineTo(x + current_width, y + current_height - BUBBLE_RADIUS);
  ctx.quadraticCurveTo(x + current_width, y + current_height, x + current_width - BUBBLE_RADIUS, y + current_height);
  ctx.lineTo(x + BUBBLE_RADIUS, y + current_height);
  ctx.quadraticCurveTo(x, y + current_height, x, y + current_height - BUBBLE_RADIUS);
  ctx.lineTo(x, y + BUBBLE_RADIUS);
  ctx.quadraticCurveTo(x, y, x + BUBBLE_RADIUS, y);
  ctx.closePath();
  ctx.fill();

  const tail_x = bubble.tail_direction === "left" ? x + 20 : x + current_width - 20;
  const tail_y = y + current_height;

  ctx.beginPath();
  ctx.moveTo(tail_x, tail_y);
  ctx.lineTo(tail_x + (bubble.tail_direction === "left" ? -TAIL_SIZE : TAIL_SIZE), tail_y + TAIL_SIZE);
  ctx.lineTo(tail_x + (bubble.tail_direction === "left" ? TAIL_SIZE : -TAIL_SIZE), tail_y);
  ctx.closePath();
  ctx.fill();

  if (bubble.has_dots) {
    const dot_count = 3;
    const dot_spacing = current_width / (dot_count + 1);
    const dot_radius = 3;

    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";

    for (let i = 0; i < dot_count; i++) {
      const phase_offset = i * 0.4;
      const dot_scale = Math.sin(frame.count * 0.1 + bubble.dot_animation_phase + phase_offset) * 0.3 + 0.7;
      const dot_x = bubble.x - current_width / 2 + dot_spacing * (i + 1);

      ctx.beginPath();
      ctx.arc(dot_x, bubble.y, dot_radius * dot_scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const line_spacing = current_height / (bubble.line_count + 1);
    const line_width = current_width * 0.6;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";

    for (let i = 0; i < bubble.line_count; i++) {
      const line_y = bubble.y - current_height / 2 + line_spacing * (i + 1);

      ctx.beginPath();
      ctx.moveTo(bubble.x - line_width / 2, line_y);
      ctx.lineTo(bubble.x + line_width / 2, line_y);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function get_chrome_fade(center_y: number, height: number, canvas_height: number) {
  const top_edge = center_y - height / 2;
  const bottom_edge = center_y + height / 2 + TAIL_SIZE;
  const room_above = (top_edge - CHROME_TOP) / CHROME_FADE;
  const room_below = (canvas_height - CHROME_BOTTOM - bottom_edge) / CHROME_FADE;
  return Math.min(1, Math.max(0, Math.min(room_above, room_below)));
}
