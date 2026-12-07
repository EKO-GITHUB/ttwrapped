import { MAX_RATING, get_habits, get_name_habits } from "@/stores/story/scroll_name";
import { clamp, draw_label, ease_out, get_outline_width, paint, trace_round_rect } from "./draw_helpers";
import { PALETTE } from "./palette";
import { get_headline_font } from "./picture_fonts";
import { Draw_Picture } from "./picture_types";

const NAME_COLORS = [PALETTE.yellow, PALETTE.pink, PALETTE.aqua];
const BAR_GAP = 0.1;

/** A row for each habit: its syllable, its name and up to five bars. The rows that make the name have colors. */
export const draw_name: Draw_Picture = (ctx, { box, stats, labels, t, variant, unit }) => {
  const habits = get_habits(stats);
  const in_name = get_name_habits(stats).length;
  const pitch = Math.min(box.h / habits.length, box.w * 0.2);
  const height = pitch * 0.8;
  const tile_w = height * 1.25;
  const outline = get_outline_width(box.w);
  const first_top = box.y + (box.h - pitch * habits.length) / 2;
  const text_x = box.x + tile_w + height * 0.3;

  for (const [index, { syllable, rating }] of habits.entries()) {
    const color = index < in_name ? NAME_COLORS[index]! : PALETTE.window_off;
    const top = first_top + index * pitch;
    const progress = clamp(t * 1.8 - index * 0.14, 0, 1);
    if (progress <= 0) continue;

    trace_round_rect(ctx, box.x + outline / 2, top, tile_w, height, height * 0.2);
    paint(ctx, color, outline);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = get_headline_font(height * 0.72);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(syllable, box.x + outline / 2 + tile_w / 2, top + height * 0.75);

    const has_text = variant !== "tile";
    if (has_text) {
      draw_label(ctx, labels[index] ?? "", text_x, top + height * 0.24, {
        size: Math.min(16 * unit, height * 0.42),
        color: PALETTE.paper,
      });
    }
    const bar_h = height * (has_text ? 0.36 : 0.56);
    const bar_y = top + height - bar_h - (has_text ? 0 : height * 0.22);
    const bar_pitch = (box.x + box.w - text_x + BAR_GAP * height) / MAX_RATING;
    const shown = Math.ceil(rating * ease_out(progress));
    for (let bar = 0; bar < MAX_RATING; bar += 1) {
      trace_round_rect(ctx, text_x + bar * bar_pitch, bar_y, bar_pitch - BAR_GAP * height, bar_h, bar_h * 0.3);
      paint(ctx, bar < shown ? color : PALETTE.ink, bar < shown ? outline : 0);
    }
  }
};
