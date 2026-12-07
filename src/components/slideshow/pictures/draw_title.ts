import { MAX_RATING, get_habits } from "@/stores/story/scroll_title";
import {
  clamp,
  draw_label,
  ease_out,
  fit_labels,
  follow_reading_direction,
  get_outline_width,
  paint,
  trace_round_rect,
} from "./draw_helpers";
import { PALETTE } from "./palette";

/** The two strongest habits, which make the title. */
const TITLE_COLORS = [PALETTE.yellow, PALETTE.pink];
const BAR_GAP = 0.12;

/** A row for each habit, strongest first: what it is, and one to five bars. */
export const draw_title = follow_reading_direction((ctx, { box, stats, labels, t, variant, unit }) => {
  const habits = get_habits(stats);
  const pitch = Math.min(box.h / habits.length, box.w * 0.22);
  const height = pitch * 0.8;
  const outline = get_outline_width(box.w);
  const first_top = box.y + (box.h - pitch * habits.length) / 2;
  const left = box.x + outline / 2;
  const has_text = variant !== "tile";
  const label_size = fit_labels(ctx, labels, Math.min(18 * unit, height * 0.42), box.w - outline);
  const bar_h = height * (has_text ? 0.46 : 0.72);
  const bar_pitch = (box.w - outline + BAR_GAP * height) / MAX_RATING;

  for (const [index, { rating }] of habits.entries()) {
    const color = TITLE_COLORS[index] ?? PALETTE.window_off;
    const top = first_top + index * pitch;
    const progress = clamp(t * 1.8 - index * 0.14, 0, 1);
    if (progress <= 0) continue;

    if (has_text) {
      draw_label(ctx, labels[index] ?? "", left, top + height * 0.2, { size: label_size, color: PALETTE.paper });
    }
    const bar_y = top + height - bar_h;
    const shown = Math.ceil(rating * ease_out(progress));
    for (let bar = 0; bar < MAX_RATING; bar += 1) {
      trace_round_rect(ctx, left + bar * bar_pitch, bar_y, bar_pitch - BAR_GAP * height, bar_h, bar_h * 0.3);
      paint(ctx, bar < shown ? color : PALETTE.ink, bar < shown ? outline : 0);
    }
  }
});
