import { round_minutes } from "@/stores/story/number_text";
import { FULL_TURN, clamp, ease_out, get_outline_width, paint, trace_circle, trace_line } from "./draw_helpers";
import { PALETTE } from "./palette";
import { Draw_Picture } from "./picture_types";

const MAX_CLOCKS = 12;
const TOP = -Math.PI / 2;
const GUESSED_TIME = "rgba(255, 255, 255, 0.5)";

/**
 * One clock for every started hour of a day with TikTok. An open question shows one empty clock. A wrong guess is dashed: a
 * smaller piece inside the clocks, or clocks of its own when it needs more of them.
 */
export const draw_time: Draw_Picture = (ctx, { box, stats, t, is_question = false, guess = 0 }) => {
  const minutes = is_question ? 0 : round_minutes(stats.watch?.minutes_per_day ?? 0);
  const real_count = clamp(Math.ceil(minutes / 60), 1, MAX_CLOCKS);
  const count = clamp(Math.ceil(guess / 60), real_count, MAX_CLOCKS);
  const columns = count === 1 ? 1 : count <= 6 ? 2 : 3;
  const rows = Math.ceil(count / columns);
  const radius = Math.min(box.w / columns, box.h / rows) * 0.46;
  const pitch = radius * 2.2;
  const outline = get_outline_width(box.w) * (count === 1 ? 1.5 : 1.1);
  const shown_minutes = minutes * ease_out(t);

  for (let index = 0; index < count; index += 1) {
    const row = Math.floor(index / columns);
    const in_row = row === rows - 1 ? count - row * columns : columns;
    const x = box.x + box.w / 2 + ((index % columns) - (in_row - 1) / 2) * pitch;
    const y = box.y + box.h / 2 + (row - (rows - 1) / 2) * pitch;
    const guessed = clamp(guess / 60 - index);
    if (index < real_count) {
      draw_clock(ctx, x, y, radius, clamp(shown_minutes / 60 - index), outline);
      if (count === real_count && guess !== minutes) draw_guess(ctx, x, y, radius * 0.56, guessed, outline);
    } else {
      draw_guessed_clock(ctx, x, y, radius, guessed, outline);
    }
  }
};

/** `filled` is the part of the hour that has passed. */
function draw_clock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  filled: number,
  outline: number,
) {
  const hand_angle = TOP + filled * FULL_TURN;
  trace_circle(ctx, x, y, radius);
  paint(ctx, PALETTE.paper, outline);

  if (filled > 0.001) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, radius - outline / 2, TOP, hand_angle);
    ctx.closePath();
    paint(ctx, PALETTE.yellow, filled < 0.999 ? outline * 0.8 : 0);
    trace_circle(ctx, x, y, radius);
    paint(ctx, null, outline);
  }

  for (let mark = 0; mark < 12; mark += 1) {
    const angle = (mark / 12) * FULL_TURN;
    const inner = mark % 3 === 0 ? 0.82 : 0.9;
    const [cos, sin] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
    trace_line(ctx, x + cos * inner, y + sin * inner, x + cos * 0.95, y + sin * 0.95);
    paint(ctx, null, outline * 0.7);
  }

  trace_line(ctx, x, y, x + Math.cos(hand_angle) * radius * 0.74, y + Math.sin(hand_angle) * radius * 0.74);
  paint(ctx, null, outline * 1.5);
  trace_circle(ctx, x, y, outline * 1.7);
  paint(ctx, PALETTE.red, outline * 0.8);
}

function draw_guess(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  guessed: number,
  outline: number,
) {
  if (guessed <= 0) return;
  trace_piece(ctx, x, y, radius, guessed);
  paint_dashed(ctx, outline);
}

function draw_guessed_clock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  guessed: number,
  outline: number,
) {
  trace_piece(ctx, x, y, radius, guessed);
  paint(ctx, GUESSED_TIME);
  trace_circle(ctx, x, y, radius);
  paint_dashed(ctx, outline);
  if (guessed < 1) {
    const angle = TOP + guessed * FULL_TURN;
    trace_line(ctx, x, y, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    paint_dashed(ctx, outline);
  }
}

function trace_piece(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, part: number) {
  ctx.beginPath();
  if (part < 1) ctx.moveTo(x, y);
  ctx.arc(x, y, radius, TOP, TOP + part * FULL_TURN);
  ctx.closePath();
}

function paint_dashed(ctx: CanvasRenderingContext2D, outline: number) {
  ctx.save();
  ctx.setLineDash([outline * 1.6, outline * 2.8]);
  paint(ctx, null, outline * 1.2);
  ctx.restore();
}
