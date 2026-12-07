import {
  cut_text,
  draw_label,
  ease_out,
  get_label_size,
  get_outline_width,
  paint,
  trace_circle,
  trace_line,
  trace_round_rect,
} from "./draw_helpers";
import { PALETTE } from "./palette";
import { get_text_font } from "./picture_fonts";
import { Draw_Picture } from "./picture_types";

/** Search fields with the terms blacked out. A bar shows on how many days, not how long the term is. */
export const draw_searches: Draw_Picture = (ctx, { box, stats, labels, t, variant, terms, unit }) => {
  const searches = stats.searches?.top ?? [];
  const most = searches[0]?.days ?? 1;
  const outline = get_outline_width(box.w);
  const pitch = Math.min(box.h / searches.length, box.w * 0.22);
  const height = pitch * 0.72;
  const first_top = box.y + (box.h - pitch * searches.length) / 2 + (pitch - height) / 2;
  const label_size = get_label_size(unit);
  ctx.font = get_text_font(label_size, 600);
  const label_room =
    variant === "tile" ? 0 : Math.max(0, ...labels.map((label) => ctx.measureText(label).width)) + label_size;

  for (const [index, { days }] of searches.entries()) {
    const top = first_top + index * pitch;
    const middle = top + height / 2;
    const text_x = box.x + height * 0.95;
    const text_room = box.w - height * 1.35 - label_room;
    const progress = ease_out(t * 1.6 - index * 0.12);
    const term = terms?.[index];

    trace_round_rect(ctx, box.x + outline, top, box.w - outline * 2, height, height / 2);
    paint(ctx, PALETTE.paper, outline);
    draw_magnifier(ctx, box.x + height * 0.46, top + height * 0.46, height * 0.17, outline);

    if (term) {
      const size = Math.min(17 * unit, height * 0.5);
      ctx.font = get_text_font(size, 600);
      draw_label(ctx, cut_text(ctx, term, text_room), text_x, middle, { size });
    } else if (progress > 0) {
      const length = Math.max(height * 0.4, text_room * (days / most) * progress);
      trace_round_rect(ctx, text_x, top + height * 0.3, length, height * 0.4, height * 0.1);
      paint(ctx, PALETTE.ink);
    }

    if (variant !== "tile" && t > 0.9) {
      draw_label(ctx, labels[index] ?? "", box.x + box.w - height * 0.42, middle, { size: label_size, align: "right" });
    }
  }
};

function draw_magnifier(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, outline: number) {
  trace_circle(ctx, x, y, radius);
  paint(ctx, null, outline * 1.1);
  trace_line(ctx, x + radius * 0.75, y + radius * 0.75, x + radius * 1.6, y + radius * 1.6);
  paint(ctx, null, outline * 1.4);
}
