import { get_chat_view } from "@/stores/story/slide_copy";
import {
  draw_label,
  ease_out,
  fit_labels,
  follow_reading_direction,
  get_label_size,
  get_moved_box,
  paint,
} from "./draw_helpers";
import { PALETTE } from "./palette";

const SPLIT_COLUMNS = 4;
const SINGLE_COLUMNS = 6;
const ROW_HEIGHT = 0.8;

/** Piles of speech bubbles: to and from the person when both sent a similar amount, otherwise one for everything. */
export const draw_chats = follow_reading_direction((ctx, input) => {
  const { stats, labels, t, variant, unit } = input;
  const box = get_moved_box(input);
  if (!stats.chats) return;
  const { videos_received, videos_sent } = stats.chats;
  const view = get_chat_view(stats.chats);
  const to_bubbles = (count: number) => (count === 0 ? 0 : Math.max(1, Math.round(count / view.unit)));

  if (!view.is_split) {
    const bubbles = to_bubbles(view.count);
    const cell = get_cell_size(bubbles, SINGLE_COLUMNS, box.w, box.h);
    draw_pile(ctx, {
      bubbles,
      columns: SINGLE_COLUMNS,
      x: box.x + (box.w - cell * SINGLE_COLUMNS) / 2,
      ground: box.y + box.h,
      cell,
      drop: box.h * 0.4,
      is_own: false,
      t,
    });
    return;
  }

  const label_size = get_label_size(unit);
  const label_room = variant === "tile" ? 0 : label_size * 1.8;
  const bubbles = to_bubbles(Math.max(videos_received, videos_sent));
  const cell = get_cell_size(bubbles, SPLIT_COLUMNS, box.w * 0.47, box.h - label_room);
  const pile_width = cell * SPLIT_COLUMNS;
  const gap = box.w * 0.03;
  const middle = box.x + box.w / 2;
  const shared = { columns: SPLIT_COLUMNS, ground: box.y + box.h - label_room, cell, drop: box.h * 0.4, t };

  draw_pile(ctx, { ...shared, bubbles: to_bubbles(videos_received), x: middle - gap - pile_width, is_own: false });
  draw_pile(ctx, { ...shared, bubbles: to_bubbles(videos_sent), x: middle + gap, is_own: true });
  if (variant === "tile") return;

  const label_y = box.y + box.h - label_room * 0.35;
  const [received = "", sent = ""] = labels;
  // Each label is centred under its pile, between the other label and the picture's edge.
  const room = Math.min(pile_width + gap * 2 - label_size * 0.6, box.w - pile_width - gap * 2);
  const size = fit_labels(ctx, labels, label_size, room);
  draw_label(ctx, received, middle - gap - pile_width / 2, label_y, { size, align: "center" });
  draw_label(ctx, sent, middle + gap + pile_width / 2, label_y, { size, align: "center" });
});

function get_cell_size(bubbles: number, columns: number, width: number, height: number) {
  const rows = Math.ceil(bubbles / columns);
  return Math.min(width / columns, height / (rows * ROW_HEIGHT + 0.1));
}

type Pile = {
  bubbles: number;
  columns: number;
  x: number;
  ground: number;
  cell: number;
  drop: number;
  is_own: boolean;
  t: number;
};

/** Drawn from the top down, so that a bubble lies over the tail of the one above it. */
function draw_pile(ctx: CanvasRenderingContext2D, { bubbles, columns, x, ground, cell, drop, is_own, t }: Pile) {
  for (let index = bubbles - 1; index >= 0; index -= 1) {
    const landed = ease_out(t * 2.2 - (index / 36) * 1.2 - (is_own ? 0.03 : 0));
    if (landed <= 0) continue;
    const row = Math.floor(index / columns);
    const column = is_own ? columns - 1 - (index % columns) : index % columns;
    const top = ground - (row + 1) * cell * ROW_HEIGHT - (1 - landed) * drop;
    trace_bubble(ctx, x + (column + 0.07) * cell, top, cell * 0.86, cell * 0.5, is_own);
    paint(ctx, is_own ? PALETTE.blue : PALETTE.paper, cell * 0.055);
  }
}

function trace_bubble(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
  is_tail_right: boolean,
) {
  const radius = height * 0.42;
  const right = left + width;
  const bottom = top + height;

  ctx.beginPath();
  ctx.moveTo(left + radius, top);
  ctx.arcTo(right, top, right, top + radius, radius);
  ctx.arcTo(right, bottom, right - radius, bottom, radius);
  if (is_tail_right) {
    ctx.lineTo(right - radius * 0.5, bottom);
    ctx.lineTo(right - radius * 0.35, bottom + height * 0.3);
    ctx.lineTo(right - radius * 1.6, bottom);
  } else {
    ctx.lineTo(left + radius * 1.6, bottom);
    ctx.lineTo(left + radius * 0.35, bottom + height * 0.3);
    ctx.lineTo(left + radius * 0.5, bottom - height * 0.04);
  }
  ctx.arcTo(left, bottom, left, bottom - radius, radius);
  ctx.arcTo(left, top, left + radius, top, radius);
  ctx.closePath();
}
