import { is_rtl } from "@/i18n/texts";
import { DAY } from "@/stores/story/calculate_story_stats";
import { get_months } from "@/stores/story/story_text";
import {
  clamp,
  draw_label,
  ease_out,
  follow_reading_direction,
  get_label_size,
  get_outline_width,
  measure_label_height,
  measure_labels,
  paint,
  trace_round_rect,
} from "./draw_helpers";
import { PALETTE } from "./palette";

const DAYS_IN_ROW = 31;
const MAX_ROW_HEIGHT = 2.6;
const MIN_BAR = 0.14;
/** From few to many videos. */
const COLORS = ["#6ED6E4", "#38B2DE", "#3D86E8", PALETTE.blue];

/** A calendar with a row for each month and a bar for each day, higher and darker with more videos. */
export const draw_days = follow_reading_direction((ctx, { frame, box, stats, labels, t, variant, unit, mark_spot }) => {
  if (!stats.watch) return;
  const { per_day, busiest_day } = stats.watch;
  const { start_day, end_day } = stats.period;
  const months = get_months(stats.period);
  const label_size = get_label_size(unit);
  const label_room =
    variant === "tile" ? 0 : Math.max(label_size * 2.5, measure_labels(ctx, labels, label_size) + label_size * 0.4);
  const column = (box.w - label_room) / DAYS_IN_ROW;
  const row = Math.min(box.h / months.length, label_room > 0 ? label_size * MAX_ROW_HEIGHT * 1.2 : Infinity);
  const top = box.y + (box.h - row * months.length) / 2;
  const highest = Math.max(...per_day, 1);
  // Marks above and below letters would run into the next month's name.
  const labelled_rows = row < measure_label_height(ctx, labels, label_size) ? 2 : 1;
  const bar_width = column * 0.76;
  const bar_room = row * 0.82;

  for (const [index, month] of months.entries()) {
    const ground = top + (index + 1) * row - row * 0.09;
    if (variant !== "tile" && index % labelled_rows === 0) {
      draw_label(ctx, labels[index] ?? "", box.x, ground - bar_room / 2, { size: label_size });
    }

    for (let day = month; new Date(day * DAY).getUTCMonth() === new Date(month * DAY).getUTCMonth(); day += 1) {
      if (day < start_day || day > end_day) continue;
      const x = box.x + label_room + (day - month) * column + (column - bar_width) / 2;
      const count = per_day[day - start_day] ?? 0;
      const grown = ease_out(t * 2 - (day - start_day) / per_day.length);
      if (count === 0) {
        trace_round_rect(ctx, x, ground - bar_width * 0.5, bar_width, bar_width * 0.5, bar_width * 0.25);
        paint(ctx, "rgba(35, 33, 88, 0.2)");
        continue;
      }
      const share = Math.sqrt(count / highest);
      const height = bar_room * Math.max(MIN_BAR, share) * grown;
      const is_busiest = day === busiest_day.day && !busiest_day.is_tied;
      trace_round_rect(ctx, x, ground - height, bar_width, height, bar_width * 0.3);
      paint(
        ctx,
        is_busiest ? PALETTE.red : COLORS[clamp(Math.floor(share * COLORS.length), 0, COLORS.length - 1)]!,
        is_busiest ? get_outline_width(box.w) * 0.6 : 0,
      );
      if (is_busiest && t >= 1) {
        mark_spot?.({ x: is_rtl() ? frame.w - x - bar_width : x, y: ground - height, w: bar_width, h: height });
      }
    }
  }
});
