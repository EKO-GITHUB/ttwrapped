import { USAGE_STUDY, get_study_place } from "@/stores/story/usage_study";
import {
  FULL_TURN,
  draw_label,
  ease_out,
  fit_labels,
  follow_reading_direction,
  get_label_size,
  paint,
  trace_round_rect,
} from "./draw_helpers";
import { PALETTE } from "./palette";
import { get_text_font } from "./picture_fonts";

/** The people of the study, from the fewest videos to the most. The quarters the person can be in stand out. */
export const draw_crowd = follow_reading_direction((ctx, { box, stats, labels, t, variant, unit }) => {
  const place = get_study_place(stats);
  if (!place) return;

  const has_labels = variant !== "tile";
  const label_size = get_label_size(unit);
  const flag_room = has_labels ? label_size * 2.9 : 0;
  const label_room = has_labels ? label_size * 1.7 : 0;
  const height = box.h - flag_room - label_room;
  const rows = Math.max(4, Math.round(Math.sqrt((USAGE_STUDY.people * height) / box.w / 1.12)));
  const columns = Math.ceil(USAGE_STUDY.people / rows);
  const cell = Math.min(box.w / columns, height / rows / 1.12);
  const left = box.x + (box.w - cell * columns) / 2;
  const ground = box.y + box.h - label_room;
  const [lowest, highest] = [place.lowest / 4, (place.highest + 1) / 4];

  for (let index = 0; index < USAGE_STUDY.people; index += 1) {
    const arrival = ease_out(t * 2.4 - (index / USAGE_STUDY.people) * 1.2);
    if (arrival <= 0) continue;
    const column = Math.floor(index / rows);
    const share = (index + 0.5) / USAGE_STUDY.people;
    const is_near = share >= lowest && share < highest;
    const x = left + (column + 0.5) * cell;
    const y = ground - (index % rows) * cell * 1.12;
    trace_person(ctx, x, y, cell * 0.86 * arrival);
    paint(ctx, is_near && t > 0.55 ? PALETTE.yellow : PALETTE.window_off);
  }
  if (!has_labels) return;

  const [fewer = "", more = "", you = ""] = labels;
  const label_y = box.y + box.h - label_room * 0.35;
  const size = fit_labels(ctx, [fewer, more], label_size, (cell * columns) / 2 - label_size * 0.5);
  draw_label(ctx, fewer, left, label_y, { size, color: PALETTE.paper });
  draw_label(ctx, more, left + cell * columns, label_y, { size, color: PALETTE.paper, align: "end" });
  if (t <= 0.6) return;

  const top = ground - rows * cell * 1.12;
  const from = left + lowest * cell * columns;
  const to = left + highest * cell * columns;
  draw_flag(ctx, { text: you, from, to, y: top - label_size * 0.55, size: label_size * 1.1 });
});

/** Head and shoulders, standing on `y`. */
function trace_person(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(x - size * 0.42, y);
  ctx.arc(x, y - size * 0.12, size * 0.42, Math.PI * 0.95, Math.PI * 2.05);
  ctx.lineTo(x + size * 0.42, y);
  ctx.closePath();
  ctx.moveTo(x + size * 0.27, y - size * 0.72);
  ctx.arc(x, y - size * 0.72, size * 0.27, 0, FULL_TURN);
}

type Flag = { text: string; from: number; to: number; y: number; size: number };

/** A bracket over the people it speaks of, with a name tag on top. */
function draw_flag(ctx: CanvasRenderingContext2D, { text, from, to, y, size }: Flag) {
  const middle = (from + to) / 2;
  ctx.beginPath();
  ctx.moveTo(from + size * 0.15, y + size * 0.3);
  ctx.lineTo(from + size * 0.15, y - size * 0.1);
  ctx.lineTo(to - size * 0.15, y - size * 0.1);
  ctx.lineTo(to - size * 0.15, y + size * 0.3);
  paint(ctx, null, size * 0.16, PALETTE.yellow);

  ctx.font = get_text_font(size, 600);
  const width = ctx.measureText(text).width + size * 1.2;
  trace_round_rect(ctx, middle - width / 2, y - size * 1.75, width, size * 1.55, size * 0.78);
  paint(ctx, PALETTE.yellow);
  draw_label(ctx, text, middle, y - size * 0.96, { size, align: "center" });
}
