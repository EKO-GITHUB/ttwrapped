"use client";

import React, { useEffect, useRef } from "react";
import { REDUCED_MOTION_FRAMES } from "@/components/slideshow/backgrounds/useCanvasAnimation";
import { useReduced_Motion } from "@/hooks/useReduced_Motion";
import { useData_store } from "@/stores/useData_store";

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
  const canvas_ref = useRef<HTMLCanvasElement>(null);
  const is_exporting = useData_store((state) => state.is_exporting);
  const reduced_motion = useReduced_Motion();

  useEffect(() => {
    const canvas = canvas_ref.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize_canvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize_canvas();

    const shapes: Floating_Shape[] = [];
    let animation_frame: number;
    let frame_count = is_exporting ? 100 : 0;

    const colors = ["#FF6B9D", "#4ECDC4", "#A29BFE", "#74B9FF", "#55E6C1"];

    for (let i = 0; i < 8; i++) {
      shapes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        size: 60 + Math.random() * 80,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: is_exporting ? Math.random() * Math.PI * 2 * 10 : Math.random() * Math.PI * 2,
        rotation_speed: (Math.random() - 0.5) * 0.01,
        opacity: 0.15 + Math.random() * 0.1,
      });
    }

    const draw_shape = (shape: Floating_Shape) => {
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
    };

    const update_shape = (shape: Floating_Shape) => {
      shape.x += shape.vx;
      shape.y += shape.vy;
      shape.rotation += shape.rotation_speed;

      if (shape.x < -shape.size) shape.x = canvas.width + shape.size;
      if (shape.x > canvas.width + shape.size) shape.x = -shape.size;
      if (shape.y < -shape.size) shape.y = canvas.height + shape.size;
      if (shape.y > canvas.height + shape.size) shape.y = -shape.size;
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      frame_count++;

      shapes.forEach((shape) => {
        update_shape(shape);
        draw_shape(shape);
      });

      if (!reduced_motion) animation_frame = requestAnimationFrame(animate);
    };

    const handle_resize = () => {
      resize_canvas();
      if (reduced_motion) animate();
    };

    if (reduced_motion) {
      for (let frame = 0; frame < REDUCED_MOTION_FRAMES; frame++) animate();
    } else {
      animation_frame = requestAnimationFrame(animate);
    }
    window.addEventListener("resize", handle_resize);

    return () => {
      cancelAnimationFrame(animation_frame);
      window.removeEventListener("resize", handle_resize);
    };
  }, [is_exporting, reduced_motion]);

  return (
    <canvas
      ref={canvas_ref}
      className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-purple-950 to-pink-950"
    />
  );
}
