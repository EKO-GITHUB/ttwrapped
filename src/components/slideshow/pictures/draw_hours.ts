import { draw_label, get_label_size, get_outline_width, paint, trace_round_rect } from "./draw_helpers";
import { PALETTE } from "./palette";
import { Draw_Picture } from "./picture_types";

const FIRST_HOUR = 5;
const HOURS_PER_PART = 6;

/** A skyline of 100 windows over 24 hours, from 5 AM on. The busiest part of the day is lit. */
export const draw_hours: Draw_Picture = (ctx, { box, stats, labels, t, variant, unit }) => {
  const watch = stats.watch;
  if (!watch) return;

  const label_size = get_label_size(unit);
  const label_room = variant === "tile" ? 0 : label_size * 1.7;
  const ground = box.y + box.h - label_room;
  const highest = Math.max(...watch.windows, 1);
  const column_width = box.w / 24;
  const window_width = column_width * 0.78;
  const floor_height = Math.min(window_width * 3, (box.h - label_room) / highest);

  for (let column = 0; column < 24; column += 1) {
    const is_lit = watch.winner === null || Math.floor(column / HOURS_PER_PART) === watch.winner;
    const windows = watch.windows[(column + FIRST_HOUR) % 24] ?? 0;
    for (let floor = 0; floor < windows; floor += 1) {
      if (t * 1.5 * highest - floor - column * 0.1 <= 0) break;
      trace_round_rect(
        ctx,
        box.x + column * column_width + (column_width - window_width) / 2,
        ground - (floor + 0.9) * floor_height,
        window_width,
        floor_height * 0.78,
        window_width * 0.22,
      );
      paint(ctx, is_lit ? PALETTE.yellow : PALETTE.window_off);
    }
  }

  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(box.x, ground, box.w, Math.max(1, get_outline_width(box.w) * 0.7));
  if (variant === "tile") return;
  for (const [part, label] of labels.entries()) {
    draw_label(ctx, label, box.x + part * HOURS_PER_PART * column_width, ground + label_room * 0.62, {
      size: label_size,
      color: PALETTE.paper,
    });
  }
};
