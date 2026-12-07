import { estimate_video_time } from "@/stores/story/calculate_story_stats";
import { FULL_TURN, clamp, ease_out, get_outline_width } from "./draw_helpers";
import { PALETTE } from "./palette";
import { Box, Draw_Picture } from "./picture_types";

const PIECE_COLORS = [PALETTE.paper, PALETTE.yellow, PALETTE.aqua, PALETTE.coral];
const SECOND = 1000;
const TIME_PER_TURN = 20 * 60 * SECOND;
const STEPS = 1600;

/** The busiest day as one band wound up from the outside. Each piece is a video, as long as the time until the next. */
export const draw_day: Draw_Picture = (ctx, { box, stats, t }) => {
  const times = stats.watch?.busiest_day.times ?? [];
  const lengths = times.map((time, index) =>
    Math.max(SECOND, estimate_video_time((times[index + 1] ?? Infinity) - time)),
  );
  const total = lengths.reduce((a, b) => a + b, 0);
  if (total === 0) return;

  const spiral = create_spiral(box, total);
  const outline = Math.min(get_outline_width(box.w), spiral.band * 0.3);
  const visible = ease_out(t);

  trace_spiral(ctx, spiral, 0, Math.max(0.01, spiral.to_angle(visible)));
  ctx.lineCap = "round";
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = spiral.band + outline * 1.6;
  ctx.stroke();

  ctx.lineCap = "butt";
  ctx.lineWidth = spiral.band;
  let passed = 0;
  for (const [index, length] of lengths.entries()) {
    const start = passed / total;
    if (start > visible) break;
    passed += length;
    const from = spiral.to_angle(start);
    const to = spiral.to_angle(Math.min(passed / total, visible));
    const gap = Math.min(0.9, spiral.length * (length / total) * 0.25) / spiral.get_radius(from);
    trace_spiral(ctx, spiral, from, Math.max(from + 0.002, to - gap));
    ctx.strokeStyle = PIECE_COLORS[index % PIECE_COLORS.length] ?? PALETTE.paper;
    ctx.stroke();
  }
};

type Spiral = ReturnType<typeof create_spiral>;

/** Longer days get more turns. `to_angle` turns a part of the band's length into the angle where it is. */
function create_spiral(box: Box, total: number) {
  const outer = Math.min(box.w, box.h) / 2 - get_outline_width(box.w);
  const inner = outer * 0.2;
  const turns = clamp(total / TIME_PER_TURN + 2.2, 2.6, 6.2);
  const pitch = (outer - inner) / turns;
  const band = pitch * 0.66;
  const full_angle = turns * FULL_TURN;
  const get_radius = (angle: number) => outer - band / 2 - (pitch * angle) / FULL_TURN;

  const length_at = new Float64Array(STEPS + 1);
  for (let step = 1; step <= STEPS; step += 1) {
    length_at[step] = length_at[step - 1]! + (get_radius((step / STEPS) * full_angle) * full_angle) / STEPS;
  }
  const length = length_at[STEPS]!;

  const to_angle = (part: number) => {
    const target = part * length;
    let low = 0;
    let high = STEPS;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (length_at[middle]! <= target) low = middle;
      else high = middle;
    }
    const step_length = length_at[high]! - length_at[low]! || 1;
    return ((low + (target - length_at[low]!) / step_length) / STEPS) * full_angle;
  };

  return { center: { x: box.x + box.w / 2, y: box.y + box.h / 2 }, band, length, get_radius, to_angle };
}

function trace_spiral(ctx: CanvasRenderingContext2D, { center, get_radius }: Spiral, from: number, to: number) {
  const steps = Math.max(2, Math.ceil((to - from) / 0.06));
  ctx.beginPath();
  for (let step = 0; step <= steps; step += 1) {
    const angle = from + ((to - from) * step) / steps;
    const radius = get_radius(angle);
    ctx.lineTo(center.x + Math.sin(angle) * radius, center.y - Math.cos(angle) * radius);
  }
}
