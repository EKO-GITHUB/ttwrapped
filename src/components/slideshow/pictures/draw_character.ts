import { Story_Stats } from "@/stores/story/story_types";
import { FULL_TURN, clamp, ease_out, get_outline_width, paint, trace_circle } from "./draw_helpers";
import { PALETTE } from "./palette";
import { Draw_Picture } from "./picture_types";

type Buckets = Story_Stats["buckets"];

/** Rays start at the lower left and end at the lower right, so nothing lies under the text below. */
const HALF_FAN = (115 / 360) * FULL_TURN;
const MIN_RAYS = 4;
const MAX_RAY_LENGTH = 1.1;
/** The disc stays empty until then, so the animal comes as a surprise, together with its name. */
const OPENS_AT = 0.7;

export type Character_Fan = {
  x: number;
  y: number;
  disc_radius: number;
  /** How far the busiest week's ray goes beyond the disc. */
  ray_length: number;
  buckets: Buckets;
  art?: CanvasImageSource;
  t: number;
};

/** The character on a disc, with the weeks or days as a fan of rays from left to right. */
export const draw_character: Draw_Picture = (ctx, { box, stats: { buckets }, t, art }) => {
  const x = box.x + box.w / 2;

  if (!has_rays(buckets)) {
    const disc_radius = Math.min(box.w, box.h) * 0.42;
    draw_character_fan(ctx, { x, y: box.y + box.h / 2, disc_radius, ray_length: 0, buckets, art, t });
    return;
  }

  const disc_radius = Math.min(box.w * 0.35, box.h * 0.34);
  const ray_length = fit_rays(buckets, disc_radius, { side: box.w / 2, top: box.h - disc_radius });
  const height = get_fan_top(buckets, disc_radius, ray_length) + disc_radius;
  const y = box.y + (box.h + height) / 2 - disc_radius;
  draw_character_fan(ctx, { x, y, disc_radius, ray_length, buckets, art, t });
};

export function has_rays({ items }: Buckets) {
  return items.filter((item) => item.count > 0).length >= MIN_RAYS;
}

/**
 * The longest scale at which every ray stays inside `room`, measured from the centre. Rays that point up have more room
 * than those to the sides, so it depends on when the busy weeks were.
 */
export function fit_rays(buckets: Buckets, disc_radius: number, room: { side: number; top: number }) {
  const margin = get_ray_width(buckets, disc_radius) / 2 + get_outline_width(disc_radius * 2);
  let longest = disc_radius * MAX_RAY_LENGTH;
  for (const { angle, share } of get_rays(buckets)) {
    if (share === 0) continue;
    const to_side = (room.side - margin) / Math.max(0.001, Math.abs(Math.sin(angle)));
    const to_top = Math.cos(angle) > 0 ? (room.top - margin) / Math.max(0.001, Math.cos(angle)) : Infinity;
    longest = Math.min(longest, (Math.min(to_side, to_top) - disc_radius) / share);
  }
  return Math.max(0, longest);
}

export function draw_character_fan(ctx: CanvasRenderingContext2D, fan: Character_Fan) {
  const { x, y, disc_radius, art, t } = fan;
  const opening = ease_out((t - OPENS_AT) / (1 - OPENS_AT));
  const outline = get_outline_width(disc_radius * 2) * 2;
  if (has_rays(fan.buckets)) draw_rays(ctx, fan);

  trace_circle(ctx, x, y, disc_radius);
  paint(ctx, PALETTE.paper);
  if (art && opening > 0) {
    trace_circle(ctx, x, y, disc_radius * opening);
    ctx.save();
    ctx.clip();
    ctx.drawImage(art, x - disc_radius, y - disc_radius, disc_radius * 2, disc_radius * 2);
    ctx.restore();
    if (opening < 1) paint(ctx, null, outline / 2);
  }
  trace_circle(ctx, x, y, disc_radius - outline / 2);
  paint(ctx, null, outline);
}

function draw_rays(ctx: CanvasRenderingContext2D, { x, y, disc_radius, ray_length, buckets, t }: Character_Fan) {
  const width = get_ray_width(buckets, disc_radius);
  const outline = clamp(width * 0.22, 1, get_outline_width(disc_radius * 2) * 1.2);

  for (const [index, { angle, share }] of get_rays(buckets).entries()) {
    const growth = ease_out(t * 1.6 - (index / buckets.items.length) * 0.6);
    const length = ray_length * share * growth;
    if (length < 1) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.roundRect(-width / 2, -disc_radius - length, width, length + disc_radius * 0.1, [width / 2, width / 2, 0, 0]);
    paint(ctx, index === buckets.busiest ? PALETTE.red : PALETTE.yellow, outline);
    ctx.restore();
  }
}

/** Angles go clockwise from straight up. */
function get_rays({ items, most }: Buckets) {
  return items.map(({ count }, index) => ({
    angle: -HALF_FAN + ((index + 0.5) / items.length) * HALF_FAN * 2,
    share: count / (most || 1),
  }));
}

function get_ray_width({ items }: Buckets, disc_radius: number) {
  return Math.min(disc_radius * 0.2, ((disc_radius * HALF_FAN * 2) / items.length) * 0.74);
}

/** How far the rays reach above the centre. */
function get_fan_top(buckets: Buckets, disc_radius: number, ray_length: number) {
  return Math.max(
    disc_radius,
    ...get_rays(buckets).map(({ angle, share }) => Math.cos(angle) * (disc_radius + ray_length * share)),
  );
}
