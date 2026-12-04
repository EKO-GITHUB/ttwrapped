"use client";

import { useRef } from "react";
import { type Canvas_Frame, useCanvasAnimation } from "@/components/slideshow/backgrounds/useCanvasAnimation";
import { useData_store } from "@/stores/useData_store";

const BURST_PADDING = 100;

const SHARE_COLORS = [
  "#FF6B9D",
  "#4ECDC4",
  "#45B7D1",
  "#FFA07A",
  "#A29BFE",
  "#FD79A8",
  "#74B9FF",
  "#55E6C1",
  "#F8B500",
  "#FC427B",
] as const;

type Share_Burst = {
  x: number;
  y: number;
  rings: Share_Ring[];
  color: string;
  next_ring_time: number;
};

type Share_Ring = {
  radius: number;
  opacity: number;
  max_radius: number;
  speed: number;
};

type Share_Arrow = {
  x: number;
  y: number;
  angle: number;
  speed: number;
  distance: number;
  max_distance: number;
  opacity: number;
  color: string;
  size: number;
};

export function Background_Shares() {
  const bursts_ref = useRef<Share_Burst[]>([]);
  const arrows_ref = useRef<Share_Arrow[]>([]);
  const is_exporting = useData_store((state) => state.is_exporting);

  const draw = (ctx: CanvasRenderingContext2D, frame: Readonly<Canvas_Frame>) => {
    const bursts = bursts_ref.current;
    const arrows = arrows_ref.current;

    if (bursts.length === 0) {
      bursts.push(...create_burst_grid(frame));
      if (is_exporting) seed_still_scene(bursts, arrows, frame);
    }

    for (const burst of bursts) {
      update_burst(burst, arrows, frame);
      for (const ring of burst.rings) draw_share_ring(ctx, ring, burst.x, burst.y, burst.color);
      draw_burst_center(ctx, burst, frame);
    }

    for (let i = arrows.length - 1; i >= 0; i--) {
      const arrow = arrows[i];
      if (!arrow) continue;
      if (update_arrow(arrow)) {
        draw_share_arrow(ctx, arrow);
      } else {
        arrows.splice(i, 1);
      }
    }
  };

  const { canvasRef } = useCanvasAnimation(draw);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 size-full bg-[linear-gradient(to_bottom_right,#3b0764,#1e1b4b,#172554)]"
    />
  );
}

function create_burst_grid(frame: Readonly<Canvas_Frame>) {
  const cols = 4;
  const rows = 2;
  const spacing_x = (frame.width - BURST_PADDING * 2) / cols;
  const spacing_y = (frame.height - BURST_PADDING * 2) / rows;
  const bursts: Share_Burst[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      bursts.push({
        x: BURST_PADDING + spacing_x * col + spacing_x / 2 + (Math.random() - 0.5) * spacing_x * 0.3,
        y: BURST_PADDING + spacing_y * row + spacing_y / 2 + (Math.random() - 0.5) * spacing_y * 0.3,
        rings: [],
        color: SHARE_COLORS[Math.floor(Math.random() * SHARE_COLORS.length)] ?? SHARE_COLORS[0],
        next_ring_time: 0,
      });
    }
  }

  return bursts;
}

function seed_still_scene(bursts: Share_Burst[], arrows: Share_Arrow[], frame: Readonly<Canvas_Frame>) {
  for (const burst of bursts) {
    const ring_count = Math.floor(Math.random() * 3);
    for (let i = 0; i < ring_count; i++) {
      burst.rings.push({
        radius: Math.random() * 150,
        opacity: Math.random() * 0.8,
        max_radius: 100 + Math.random() * 100,
        speed: 1.5 + Math.random(),
      });
    }
    burst.next_ring_time = frame.count + Math.random() * 60;
  }

  for (let i = 0; i < 5; i++) {
    const burst = bursts[Math.floor(Math.random() * bursts.length)];
    if (!burst) continue;
    const arrow = create_share_arrow(burst);
    arrow.distance = Math.random() * arrow.max_distance * 0.8;
    arrows.push(arrow);
  }
}

function create_share_arrow(burst: Share_Burst): Share_Arrow {
  return {
    x: burst.x,
    y: burst.y,
    angle: Math.random() * Math.PI * 2,
    speed: 0.5 + Math.random() * 0.1,
    distance: 0,
    max_distance: 150 + Math.random() * 100,
    opacity: 1,
    color: burst.color,
    size: 15 + Math.random() * 10,
  };
}

function update_burst(burst: Share_Burst, arrows: Share_Arrow[], frame: Readonly<Canvas_Frame>) {
  if (frame.count >= burst.next_ring_time) {
    burst.rings.push({
      radius: 0,
      opacity: 1,
      max_radius: 100 + Math.random() * 100,
      speed: 1.5 + Math.random() * 1,
    });
    burst.next_ring_time = frame.count + 30 + Math.random() * 30;

    if (Math.random() > 0.85) {
      for (let i = 0; i < 2; i++) {
        arrows.push(create_share_arrow(burst));
      }
    }
  }

  for (let i = burst.rings.length - 1; i >= 0; i--) {
    const ring = burst.rings[i];
    if (!ring) continue;
    ring.radius += ring.speed;
    ring.opacity = 1 - ring.radius / ring.max_radius;

    if (ring.radius >= ring.max_radius) {
      burst.rings.splice(i, 1);
    }
  }
}

function update_arrow(arrow: Share_Arrow) {
  arrow.distance += arrow.speed;

  const progress = arrow.distance / arrow.max_distance;
  if (progress < 0.2) {
    arrow.opacity = progress / 0.2;
  } else if (progress > 0.8) {
    arrow.opacity = (1 - progress) / 0.2;
  } else {
    arrow.opacity = 1;
  }

  return arrow.distance < arrow.max_distance;
}

function draw_share_ring(ctx: CanvasRenderingContext2D, ring: Share_Ring, x: number, y: number, color: string) {
  ctx.save();
  ctx.globalAlpha = ring.opacity;

  const gradient = ctx.createRadialGradient(x, y, ring.radius * 0.8, x, y, ring.radius);
  gradient.addColorStop(0, `${color}00`);
  gradient.addColorStop(0.5, `${color}80`);
  gradient.addColorStop(1, `${color}00`);

  ctx.strokeStyle = gradient;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, ring.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `${color}40`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, ring.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function draw_share_arrow(ctx: CanvasRenderingContext2D, arrow: Share_Arrow) {
  ctx.save();

  const current_x = arrow.x + Math.cos(arrow.angle) * arrow.distance;
  const current_y = arrow.y + Math.sin(arrow.angle) * arrow.distance;

  ctx.globalAlpha = arrow.opacity;
  ctx.translate(current_x, current_y);
  ctx.rotate(arrow.angle);

  const gradient = ctx.createLinearGradient(-arrow.size, 0, arrow.size, 0);
  gradient.addColorStop(0, `${arrow.color}00`);
  gradient.addColorStop(0.5, arrow.color);
  gradient.addColorStop(1, `${arrow.color}00`);

  ctx.fillStyle = gradient;

  ctx.beginPath();
  ctx.moveTo(arrow.size * 0.8, 0);
  ctx.lineTo(-arrow.size * 0.4, arrow.size * 0.4);
  ctx.lineTo(-arrow.size * 0.2, 0);
  ctx.lineTo(-arrow.size * 0.4, -arrow.size * 0.4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = `${arrow.color}CC`;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

function draw_burst_center(ctx: CanvasRenderingContext2D, burst: Share_Burst, frame: Readonly<Canvas_Frame>) {
  const pulse = Math.sin(frame.count * 0.02) * 0.3 + 0.7;
  const radius = 8 * pulse;

  const gradient = ctx.createRadialGradient(burst.x, burst.y, 0, burst.x, burst.y, radius * 2);
  gradient.addColorStop(0, burst.color);
  gradient.addColorStop(0.5, `${burst.color}AA`);
  gradient.addColorStop(1, `${burst.color}00`);

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(burst.x, burst.y, radius * 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = burst.color;
  ctx.beginPath();
  ctx.arc(burst.x, burst.y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#FFFFFF80";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(burst.x, burst.y, radius, 0, Math.PI * 2);
  ctx.stroke();
}
