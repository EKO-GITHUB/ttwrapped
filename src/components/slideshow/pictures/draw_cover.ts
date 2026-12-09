import { clamp, ease_out, follow_reading_direction, get_outline_width, paint, trace_line } from "./draw_helpers";
import { AMOUNT_RAMP, PALETTE } from "./palette";

/** One streamer for each week or day, hanging from a line. Length and colour show the videos a day. */
export const draw_cover = follow_reading_direction((ctx, { frame, box, stats, t, variant }) => {
  const { items, busiest } = stats.buckets;
  const most = stats.buckets.most || 1;
  const pitch = frame.w / items.length;
  const outline = Math.min(get_outline_width(frame.w), pitch * 0.22);

  for (const [index, { count }] of items.entries()) {
    if (count === 0) continue;
    const share = count / most;
    const progress = ease_out(t * 1.5 - (index / items.length) * 0.5);
    const length = Math.max(pitch * 0.5, box.h * share) * progress;
    const radius = pitch * 0.42;
    ctx.beginPath();
    ctx.roundRect((index + 0.08) * pitch, box.y, radius * 2, length, [0, 0, radius, radius]);
    paint(ctx, index === busiest ? PALETTE.red : get_amount_color(share), outline);
  }

  if (variant === "tile") return;
  trace_line(ctx, 0, box.y, frame.w, box.y);
  paint(ctx, null, get_outline_width(frame.w) * 1.5);
});

function get_amount_color(share: number) {
  const index = clamp(Math.floor(share * AMOUNT_RAMP.length), 0, AMOUNT_RAMP.length - 1);
  return AMOUNT_RAMP[index] ?? PALETTE.paper;
}
