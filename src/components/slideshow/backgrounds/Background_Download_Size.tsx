"use client";

import { useRef } from "react";
import { type Canvas_Frame, useCanvasAnimation } from "@/components/slideshow/backgrounds/useCanvasAnimation";

type Data_Column = {
  x: number;
  characters: string[];
  y_positions: number[];
  speed: number;
  opacity_values: number[];
  glow_intensity: number;
};

const binary_chars = ["0", "1"] as const;
const hex_chars = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "A", "B", "C", "D", "E", "F"] as const;

export function Background_Download_Size() {
  const columns_ref = useRef<Data_Column[]>([]);
  const layout_size_ref = useRef({ width: 0, height: 0 });

  const draw = (ctx: CanvasRenderingContext2D, frame: Readonly<Canvas_Frame>) => {
    const layout_size = layout_size_ref.current;
    if (layout_size.width !== frame.width || layout_size.height !== frame.height) {
      layout_size_ref.current = { width: frame.width, height: frame.height };
      columns_ref.current = [];
    }

    if (columns_ref.current.length === 0) {
      const column_width = 20;
      const column_count = Math.ceil(frame.width / column_width);

      const get_random_character = () =>
        Math.random() < 0.6
          ? (binary_chars[Math.floor(Math.random() * binary_chars.length)] ?? binary_chars[0])
          : (hex_chars[Math.floor(Math.random() * hex_chars.length)] ?? hex_chars[0]);

      const columns: Data_Column[] = [];

      for (let i = 0; i < column_count; i++) {
        const char_count = 30 + Math.floor(Math.random() * 20);
        const characters: string[] = [];
        const y_positions: number[] = [];
        const opacity_values: number[] = [];

        for (let j = 0; j < char_count; j++) {
          characters.push(get_random_character());
          y_positions.push(j * 20 - Math.random() * frame.height);
          opacity_values.push(0);
        }

        columns.push({
          x: i * column_width,
          characters,
          y_positions,
          speed: 1 + Math.random() * 2,
          opacity_values,
          glow_intensity: 0.3 + Math.random() * 0.5,
        });
      }

      columns_ref.current = columns;
    }

    ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
    ctx.fillRect(0, 0, frame.width, frame.height);

    const draw_column = (column: Data_Column) => {
      ctx.font = "14px 'Courier New', monospace";
      ctx.textAlign = "center";

      for (let i = 0; i < column.characters.length; i++) {
        const y = column.y_positions[i];
        if (y === undefined || y < 0 || y > frame.height) continue;

        const distance_from_lead = i === 0 ? 0 : i;
        const opacity = Math.max(0, 1 - distance_from_lead * 0.05);
        column.opacity_values[i] = opacity;

        const is_lead = i === 0;
        const char = column.characters[i];
        if (char === undefined) continue;
        const is_size_unit = char.length > 1;

        if (is_lead) {
          ctx.shadowColor = is_size_unit ? "#00FFFF" : "#00FF00";
          ctx.shadowBlur = 15 * column.glow_intensity;
          ctx.fillStyle = is_size_unit ? `rgba(0, 255, 255, ${opacity})` : `rgba(0, 255, 0, ${opacity})`;
        } else {
          ctx.shadowBlur = 5 * column.glow_intensity;
          ctx.shadowColor = is_size_unit ? "#00AAAA" : "#00AA00";
          ctx.fillStyle = is_size_unit ? `rgba(0, 200, 200, ${opacity * 0.8})` : `rgba(0, 200, 0, ${opacity * 0.8})`;
        }

        ctx.fillText(char, column.x, y);
      }

      ctx.shadowBlur = 0;
    };

    const update_column = (column: Data_Column) => {
      const get_random_character = () =>
        Math.random() < 0.6
          ? (binary_chars[Math.floor(Math.random() * binary_chars.length)] ?? binary_chars[0])
          : (hex_chars[Math.floor(Math.random() * hex_chars.length)] ?? hex_chars[0]);

      for (let i = 0; i < column.y_positions.length; i++) {
        const current_y = column.y_positions[i];
        if (current_y === undefined) continue;
        const y = current_y + column.speed;
        column.y_positions[i] = y;

        if (y > frame.height + 100) {
          column.y_positions[i] = i > 0 ? (column.y_positions[i - 1] ?? 0) - 20 : -20;
          column.characters[i] = get_random_character();
        }
      }

      if (Math.random() < 0.05) {
        const random_index = Math.floor(Math.random() * column.characters.length);
        column.characters[random_index] = get_random_character();
      }
    };

    const draw_data_bars = () => {
      const bar_count = 8;
      const bar_width = frame.width / bar_count;

      for (let i = 0; i < bar_count; i++) {
        const x = i * bar_width;
        const height = (Math.sin(frame.time + i) * 0.5 + 0.5) * 60 + 20;

        const gradient = ctx.createLinearGradient(x, frame.height, x, frame.height - height);
        gradient.addColorStop(0, "rgba(0, 255, 100, 0.15)");
        gradient.addColorStop(1, "rgba(0, 255, 100, 0)");

        ctx.fillStyle = gradient;
        ctx.fillRect(x, frame.height - height, bar_width - 2, height);

        ctx.strokeStyle = "rgba(0, 255, 100, 0.3)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x, frame.height - height, bar_width - 2, height);
      }
    };

    draw_data_bars();
    columns_ref.current.forEach((column) => {
      update_column(column);
      draw_column(column);
    });
  };

  const { canvasRef } = useCanvasAnimation(draw);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 size-full"
    />
  );
}
