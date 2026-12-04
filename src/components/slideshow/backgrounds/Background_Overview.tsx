"use client";

import { useRef } from "react";
import { type Canvas_Frame, useCanvasAnimation } from "@/components/slideshow/backgrounds/useCanvasAnimation";
import { useData_store } from "@/stores/useData_store";

const SHAPE_COUNT = 8;
const SHAPE_COLORS = ["#FF6B9D", "#4ECDC4", "#A29BFE", "#74B9FF", "#55E6C1"] as const;

type Floating_Shape = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotation_speed: number;
  opacity: number;
};

export function Background_Overview() {
  const shapes_ref = useRef<Floating_Shape[]>([]);
  const is_exporting = useData_store((state) => state.is_exporting);

  const draw = (ctx: CanvasRenderingContext2D, frame: Readonly<Canvas_Frame>) => {
    const shapes = shapes_ref.current;

    if (shapes.length === 0) {
      for (let i = 0; i < SHAPE_COUNT; i++) shapes.push(create_shape(frame, is_exporting));
    }

    for (const shape of shapes) {
      update_shape(shape, frame);
      draw_shape(ctx, shape);
    }
  };

  const { canvasRef } = useCanvasAnimation(draw);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 size-full bg-[linear-gradient(to_bottom_right,#1e1b4b,#3b0764,#500724)]"
    />
  );
}

function create_shape(frame: Readonly<Canvas_Frame>, is_exporting: boolean): Floating_Shape {
  return {
    x: Math.random() * frame.width,
    y: Math.random() * frame.height,
    vx: (Math.random() - 0.5) * 0.3,
    vy: (Math.random() - 0.5) * 0.3,
    size: 60 + Math.random() * 80,
    color: SHAPE_COLORS[Math.floor(Math.random() * SHAPE_COLORS.length)] ?? SHAPE_COLORS[0],
    rotation: is_exporting ? Math.random() * Math.PI * 2 * 10 : Math.random() * Math.PI * 2,
    rotation_speed: (Math.random() - 0.5) * 0.01,
    opacity: 0.15 + Math.random() * 0.1,
  };
}

function update_shape(shape: Floating_Shape, frame: Readonly<Canvas_Frame>) {
  shape.x += shape.vx;
  shape.y += shape.vy;
  shape.rotation += shape.rotation_speed;

  if (shape.x < -shape.size) shape.x = frame.width + shape.size;
  if (shape.x > frame.width + shape.size) shape.x = -shape.size;
  if (shape.y < -shape.size) shape.y = frame.height + shape.size;
  if (shape.y > frame.height + shape.size) shape.y = -shape.size;
}

function draw_shape(ctx: CanvasRenderingContext2D, shape: Floating_Shape) {
  ctx.save();
  ctx.globalAlpha = shape.opacity;
  ctx.translate(shape.x, shape.y);
  ctx.rotate(shape.rotation);

  const gradient = ctx.createLinearGradient(-shape.size, -shape.size, shape.size, shape.size);
  gradient.addColorStop(0, shape.color);
  gradient.addColorStop(1, `${shape.color}00`);

  ctx.fillStyle = gradient;
  ctx.fillRect(-shape.size / 2, -shape.size / 2, shape.size, shape.size);

  ctx.restore();
}
