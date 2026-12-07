import { is_oldest_told } from "@/stores/story/slide_copy";
import {
  draw_label,
  ease_out,
  follow_reading_direction,
  get_label_size,
  get_outline_width,
  get_text_edge,
  get_wave,
  paint,
  trace_ground,
  trace_round_rect,
  trace_shape,
  turn_back,
} from "./draw_helpers";
import { PALETTE } from "./palette";

const LAYER_COLORS = [PALETTE.yellow, PALETTE.lime, PALETTE.teal, PALETTE.aqua, PALETTE.blue];
const DARK_LAYER = 4;

/** How far below the layers the fossil's centre is; the text about it stands beside it. */
const FOSSIL_DEPTH = 52;

/** The feed as ground: newest videos on top, each layer as thick as its share, the oldest one a fossil in the rock. */
export const draw_age = follow_reading_direction((ctx, { frame, box, stats, labels, t, variant, unit }) => {
  const age = stats.watch?.age;
  if (!age) return;

  const total = age.layers.reduce((a, b) => a + b, 0) || 1;
  const outline = get_outline_width(frame.w);
  const amplitude = Math.min(box.h * 0.02, frame.w * 0.015);
  const label_size = get_label_size(unit);
  const get_drop = (layer: number) => (1 - ease_out(t * 1.8 - (LAYER_COLORS.length - layer) * 0.16)) * frame.h;

  let top = box.y;
  let wave = 0;
  for (const [layer, count] of age.layers.entries()) {
    const thickness = (count / total) * box.h;
    // Two different waves would cross in a thin layer, so it gets the same one above and below.
    const next_wave = thickness > amplitude * 2.5 ? wave + 1 : wave;
    trace_ground(ctx, frame, top + get_drop(layer), wave, amplitude);
    paint(ctx, LAYER_COLORS[layer] ?? PALETTE.blue, outline);

    if (variant !== "tile" && thickness >= label_size * 2.3 && t > 0.9) {
      const x = get_text_edge(variant, unit);
      const middle_x = x + label_size * 3;
      const wave_shift = (get_wave(middle_x, frame, wave) + get_wave(middle_x, frame, next_wave)) / 2;
      draw_label(ctx, labels[layer] ?? "", x, top + thickness / 2 + wave_shift * amplitude, {
        size: label_size,
        color: layer === DARK_LAYER ? PALETTE.paper : PALETTE.ink,
      });
    }
    top += thickness;
    wave = next_wave;
  }

  trace_ground(ctx, frame, top + get_drop(LAYER_COLORS.length), wave, amplitude);
  paint(ctx, PALETTE.ink, outline);

  const voice = variant === "image" ? "me" : "you";
  if (age.oldest && variant !== "tile" && t > 0.8 && is_oldest_told(age.oldest.time, stats.period, voice)) {
    draw_fossil(ctx, get_text_edge(variant, unit), top + FOSSIL_DEPTH * unit, 50 * unit, outline);
  }
});

function draw_fossil(ctx: CanvasRenderingContext2D, left: number, y: number, height: number, outline: number) {
  ctx.save();
  ctx.translate(left + height * 0.36, y);
  turn_back(ctx);
  ctx.rotate(-0.16);
  trace_round_rect(ctx, -height * 0.3, -height / 2, height * 0.6, height, height * 0.1);
  paint(ctx, PALETTE.mint, outline * 0.4, PALETTE.paper);
  trace_shape(
    ctx,
    [
      [-0.1, 0.15],
      [0.15, 0],
      [-0.1, -0.15],
    ],
    height,
  );
  paint(ctx, PALETTE.ink);
  ctx.restore();
}
