"use client";

import { useRef } from "react";
import { type Canvas_Frame, useCanvasAnimation } from "@/components/slideshow/backgrounds/useCanvasAnimation";

type Wave_Bar = {
  y_offset: number;
  height: number;
  frequency: number;
  amplitude: number;
  speed: number;
  phase: number;
  color: string;
  opacity: number;
};

export function Background_Daily_Avg() {
  const wave_bars_ref = useRef<Wave_Bar[]>([]);
  const colors = ["#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A", "#98D8C8", "#F7DC6F", "#BB8FCE", "#85C1E2"] as const;

  const draw = (ctx: CanvasRenderingContext2D, frame: Readonly<Canvas_Frame>) => {
    const time = frame.time;

    if (wave_bars_ref.current.length === 0) {
      const bar_count = 7;
      const spacing = frame.height / (bar_count + 1);
      wave_bars_ref.current = Array.from({ length: bar_count }, (_, i) => ({
        y_offset: spacing * (i + 1),
        height: 40 + Math.random() * 30,
        frequency: 0.003 + Math.random() * 0.004,
        amplitude: 30 + Math.random() * 40,
        speed: 0.3 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
        color: colors[i % colors.length] ?? colors[0],
        opacity: 0.15 + Math.random() * 0.15,
      }));
    }

    const wave_bars = wave_bars_ref.current;

    const marker_count = 7;
    const spacing_x = frame.width / (marker_count + 1);
    for (let i = 1; i <= marker_count; i++) {
      const x = spacing_x * i;
      const pulse = Math.sin(time * 0.5 + i * 0.8) * 0.3 + 0.7;

      ctx.save();
      ctx.globalAlpha = 0.1 * pulse;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, frame.height);
      ctx.stroke();
      ctx.restore();
    }

    wave_bars.forEach((bar) => {
      ctx.save();
      ctx.globalAlpha = bar.opacity;

      const points: { x: number; y: number }[] = [];
      const step = 5;
      for (let x = -50; x <= frame.width + 50; x += step) {
        const wave_y = Math.sin(x * bar.frequency + time * bar.speed + bar.phase) * bar.amplitude;
        points.push({ x, y: bar.y_offset + wave_y });
      }

      const gradient = ctx.createLinearGradient(0, bar.y_offset - bar.height, 0, bar.y_offset + bar.height);
      gradient.addColorStop(0, `${bar.color}00`);
      gradient.addColorStop(0.5, bar.color);
      gradient.addColorStop(1, `${bar.color}00`);

      ctx.fillStyle = gradient;
      ctx.beginPath();
      points.forEach((point, i) => {
        if (i === 0) ctx.moveTo(point.x, point.y - bar.height / 2);
        else ctx.lineTo(point.x, point.y - bar.height / 2);
      });
      for (let i = points.length - 1; i >= 0; i--) {
        const point = points[i];
        if (point) ctx.lineTo(point.x, point.y + bar.height / 2);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = `${bar.color}80`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      points.forEach((point, i) => {
        if (i === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.stroke();

      ctx.restore();
    });
  };

  const { canvasRef } = useCanvasAnimation(draw);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[linear-gradient(to_bottom_right,#312e81,#581c87,#831843)]">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full [mask-image:radial-gradient(ellipse_at_center,transparent_30%,black_75%)]"
      />
    </div>
  );
}
