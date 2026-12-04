"use client";

import { useRef } from "react";
import { type Canvas_Frame, useCanvasAnimation } from "@/components/slideshow/backgrounds/useCanvasAnimation";
import { useData_store } from "@/stores/useData_store";

const DOT_PADDING = 80;
const DOTS_PER_SIDE = 6;
const PATH_SEGMENTS = 100;
const MAX_PATHS = 8;

const MESSAGE_COLORS = [
  "#FF6B9D",
  "#4ECDC4",
  "#45B7D1",
  "#A29BFE",
  "#74B9FF",
  "#55E6C1",
  "#FD79A8",
  "#F8B500",
] as const;

type Point = { x: number; y: number };

type Message_Path = {
  points: Point[];
  progress: number;
  speed: number;
  color: string;
  width: number;
  glow_intensity: number;
  start_side: "left" | "right";
  lifetime: number;
  max_lifetime: number;
};

type Message_Dot = {
  x: number;
  y: number;
  size: number;
  color: string;
  pulse_phase: number;
  side: "left" | "right";
};

export function Background_Direct_Messages() {
  const dots_ref = useRef<Message_Dot[]>([]);
  const paths_ref = useRef<Message_Path[]>([]);
  const layout_size_ref = useRef({ width: 0, height: 0 });
  const is_exporting = useData_store((state) => state.is_exporting);

  const draw = (ctx: CanvasRenderingContext2D, frame: Readonly<Canvas_Frame>) => {
    const layout_size = layout_size_ref.current;
    if (layout_size.width !== frame.width || layout_size.height !== frame.height) {
      const is_first_layout = dots_ref.current.length === 0;
      layout_size_ref.current = { width: frame.width, height: frame.height };
      dots_ref.current = create_message_dots(frame);

      if (is_first_layout && is_exporting) seed_still_scene(dots_ref.current, paths_ref.current);
    }

    const dots = dots_ref.current;
    const paths = paths_ref.current;

    if (frame.count % 40 === 0 && paths.length < MAX_PATHS) {
      const path = create_message_path(dots);
      if (path) paths.push(path);
    }

    for (const dot of dots) draw_message_dot(ctx, dot, frame);

    for (let i = paths.length - 1; i >= 0; i--) {
      const path = paths[i];
      if (!path) continue;
      if (update_message_path(path)) {
        draw_message_path(ctx, path);
      } else {
        paths.splice(i, 1);
      }
    }
  };

  const { canvasRef } = useCanvasAnimation(draw);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 size-full bg-[linear-gradient(to_bottom_right,#020617,#3b0764,#1e1b4b)]"
    />
  );
}

function create_message_dots(frame: Readonly<Canvas_Frame>) {
  const dots: Message_Dot[] = [];

  for (let i = 0; i < DOTS_PER_SIDE; i++) {
    const y = DOT_PADDING + (i / (DOTS_PER_SIDE - 1)) * (frame.height - DOT_PADDING * 2);

    for (const side of ["left", "right"] as const) {
      dots.push({
        x: side === "left" ? DOT_PADDING : frame.width - DOT_PADDING,
        y: y + (Math.random() - 0.5) * 40,
        size: 8 + Math.random() * 4,
        color: MESSAGE_COLORS[Math.floor(Math.random() * MESSAGE_COLORS.length)] ?? MESSAGE_COLORS[0],
        pulse_phase: Math.random() * Math.PI * 2,
        side,
      });
    }
  }

  return dots;
}

function seed_still_scene(dots: Message_Dot[], paths: Message_Path[]) {
  for (let i = 0; i < 4; i++) {
    const path = create_message_path(dots);
    if (!path) continue;
    path.progress = 0.2 + Math.random() * 0.6;
    path.lifetime = Math.floor(Math.random() * 100);
    paths.push(path);
  }
}

function create_message_path(dots: Message_Dot[]): Message_Path | undefined {
  const start_side = Math.random() > 0.5 ? "left" : "right";

  const left_dots = dots.filter((d) => d.side === "left");
  const right_dots = dots.filter((d) => d.side === "right");
  const start_dots = start_side === "left" ? left_dots : right_dots;
  const end_dots = start_side === "left" ? right_dots : left_dots;

  const start_dot = start_dots[Math.floor(Math.random() * start_dots.length)];
  const end_dot = end_dots[Math.floor(Math.random() * end_dots.length)];

  if (!start_dot || !end_dot) return undefined;

  const points: Point[] = [{ x: start_dot.x, y: start_dot.y }];
  const num_control_points = 3 + Math.floor(Math.random() * 3);

  for (let i = 1; i < num_control_points; i++) {
    const t = i / num_control_points;
    const x = start_dot.x + (end_dot.x - start_dot.x) * t;
    const y = start_dot.y + (end_dot.y - start_dot.y) * t;
    const curve_offset = (Math.random() - 0.5) * 100;

    points.push({ x, y: y + curve_offset });
  }

  points.push({ x: end_dot.x, y: end_dot.y });

  return {
    points,
    progress: 0,
    speed: 0.003 + Math.random() * 0.004,
    color: start_dot.color,
    width: 2 + Math.random() * 2,
    glow_intensity: 0.4 + Math.random() * 0.4,
    start_side,
    lifetime: 0,
    max_lifetime: 180 + Math.random() * 120,
  };
}

function get_point_on_curve(points: Point[], t: number): Point {
  const segment_count = points.length - 1;
  const segment_index = Math.min(Math.floor(t * segment_count), segment_count - 1);
  const segment_t = t * segment_count - segment_index;

  const p0 = points[segment_index];
  const p1 = points[segment_index + 1];
  if (!p0 || !p1) return { x: 0, y: 0 };

  return { x: p0.x + (p1.x - p0.x) * segment_t, y: p0.y + (p1.y - p0.y) * segment_t };
}

function draw_message_dot(ctx: CanvasRenderingContext2D, dot: Message_Dot, frame: Readonly<Canvas_Frame>) {
  const pulse = Math.sin(frame.count * 0.03 + dot.pulse_phase) * 0.3 + 0.7;
  const current_size = dot.size * pulse;

  const gradient = ctx.createRadialGradient(dot.x, dot.y, 0, dot.x, dot.y, current_size * 2);
  gradient.addColorStop(0, dot.color);
  gradient.addColorStop(0.5, `${dot.color}AA`);
  gradient.addColorStop(1, `${dot.color}00`);

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(dot.x, dot.y, current_size * 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = dot.color;
  ctx.beginPath();
  ctx.arc(dot.x, dot.y, current_size, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(dot.x, dot.y, current_size, 0, Math.PI * 2);
  ctx.stroke();
}

function draw_message_path(ctx: CanvasRenderingContext2D, path: Message_Path) {
  if (path.progress <= 0) return;

  ctx.save();

  const draw_length = Math.min(path.progress, 1);

  ctx.strokeStyle = path.color;
  ctx.lineWidth = path.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = path.color;
  ctx.shadowBlur = 10 * path.glow_intensity;

  ctx.beginPath();
  const start = get_point_on_curve(path.points, 0);
  ctx.moveTo(start.x, start.y);

  for (let i = 1; i <= PATH_SEGMENTS * draw_length; i++) {
    const point = get_point_on_curve(path.points, i / PATH_SEGMENTS);
    ctx.lineTo(point.x, point.y);
  }

  ctx.stroke();

  if (draw_length < 1) {
    const head_point = get_point_on_curve(path.points, draw_length);

    const gradient = ctx.createRadialGradient(head_point.x, head_point.y, 0, head_point.x, head_point.y, 8);
    gradient.addColorStop(0, path.color);
    gradient.addColorStop(1, `${path.color}00`);

    ctx.shadowBlur = 15 * path.glow_intensity;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(head_point.x, head_point.y, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function update_message_path(path: Message_Path) {
  path.progress += path.speed;
  path.lifetime += 1;

  return path.progress <= 1.3 && path.lifetime <= path.max_lifetime;
}
