import { clamp, ease_out, get_outline_width, paint, trace_round_rect } from "./draw_helpers";
import { AMOUNT_RAMP, PALETTE } from "./palette";
import { Draw_Picture } from "./picture_types";

/** One streamer for each week or day, hanging from an ink bar. Length and colour show the videos a day. */
export const draw_cover: Draw_Picture = (ctx, { frame, box, stats, t, variant }) => {
  const { items, busiest } = stats.buckets;
  const most = stats.buckets.most || 1;
  const pitch = frame.w / items.length;
  const outline = Math.min(get_outline_width(frame.w), pitch * 0.22);

  for (const [index, { count }] of items.entries()) {
    if (count === 0) continue;
    const share = count / most;
    const progress = ease_out(t * 1.5 - (index / items.length) * 0.5);
    const length = Math.max(pitch * 0.5, box.h * share) * progress;
    trace_round_rect(ctx, (index + 0.08) * pitch, box.y - pitch, pitch * 0.84, length + pitch, pitch * 0.42);
    paint(ctx, index === busiest ? PALETTE.red : get_amount_color(share), outline);
  }

  if (variant === "tile") return;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, frame.w, box.y);
};

function get_amount_color(share: number) {
  const index = clamp(Math.floor(share * AMOUNT_RAMP.length), 0, AMOUNT_RAMP.length - 1);
  return AMOUNT_RAMP[index] ?? PALETTE.paper;
}
