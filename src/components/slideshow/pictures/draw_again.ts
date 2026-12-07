import { ease_out, get_outline_width, paint, trace_heart, trace_round_rect } from "./draw_helpers";
import { PALETTE } from "./palette";
import { Draw_Picture } from "./picture_types";

const CARD_SHAPE = 1.6;
const MAX_SPREAD = 1.5;
const SPREAD_PER_CARD = 0.26;
const CARD_COLORS = [PALETTE.coral, PALETTE.teal, PALETTE.paper, PALETTE.purple, PALETTE.rose, PALETTE.aqua];

/** The same video again and again: a hand of cards, one for each day it came up, with the latest in front. */
export const draw_again: Draw_Picture = (ctx, { box, stats, t }) => {
  const days = stats.watch?.comeback?.days ?? 0;
  const spread = Math.min(MAX_SPREAD, SPREAD_PER_CARD * (days - 1));
  const reach = 1.08 * Math.sin(spread / 2) + Math.cos(spread / 2) / (2 * CARD_SHAPE);
  const height = Math.min(box.h * 0.78, (box.w / 2 / reach) * 0.96);
  const width = height / CARD_SHAPE;
  const outline = get_outline_width(box.w);
  const grip_x = box.x + box.w / 2;
  const grip_y = box.y + (box.h + height * 1.12) / 2;

  for (let card = 0; card < days; card += 1) {
    const is_front = card === days - 1;
    const angle = (days > 1 ? card / (days - 1) - 0.5 : 0) * spread * ease_out(t);
    ctx.save();
    ctx.translate(grip_x, grip_y);
    ctx.rotate(angle);
    trace_round_rect(ctx, -width / 2, -height * 1.08, width, height, width * 0.1);
    paint(ctx, is_front ? PALETTE.ink : CARD_COLORS[card % CARD_COLORS.length]!, outline);
    if (is_front) draw_face(ctx, width, -height * 0.58);
    ctx.restore();
  }
};

function draw_face(ctx: CanvasRenderingContext2D, width: number, y: number) {
  trace_heart(ctx, 0, y, width * 0.62);
  paint(ctx, PALETTE.red);
}
