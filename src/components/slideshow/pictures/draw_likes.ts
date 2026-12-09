import { get_pile_unit, get_tenths, get_tile_unit, round_ratio } from "@/stores/story/number_text";
import { clamp, ease_out, get_outline_width, paint, trace_heart, trace_round_rect } from "./draw_helpers";
import { PALETTE } from "./palette";
import { Box, Draw_Picture } from "./picture_types";

const PHONE_SHAPE = 1.78;
const QUESTION_TILE_SHAPE = 1.4;
const MAX_COLUMNS = 90;
/** A single heart among many tiles still has to be seen in a small preview, so it is drawn larger than its tile. */
const SMALL_TILE_WIDTH = 0.12;
const LONE_HEART_WIDTH = 0.17;
/** How much smaller tiles may get when that fills the last row. */
const FULL_ROWS_BONUS = 1.3;
/** The order in which up to 10 tiles get hearts, so they don't fill up from a corner. */
const HEART_ORDER = [1, 5, 6, 8, 3, 0, 9, 4, 2, 7];

/**
 * One tile for each video it took to get a like, and the one that got it. Without watch history, hearts only. An open question
 * shows a single tile.
 */
export const draw_likes: Draw_Picture = (ctx, { box, stats, t, is_question = false }) => {
  if (is_question) {
    const w = Math.min(box.w, box.h / QUESTION_TILE_SHAPE);
    draw_tiles(ctx, { ...box, x: box.x + (box.w - w) / 2, w }, 1, [0], 1);
    return;
  }
  if (!stats.likes) return;
  const { count, ratio } = stats.likes;

  if (ratio === null) {
    const hearts = Math.max(1, Math.round(count / get_pile_unit(count)));
    const every_tile = Array.from({ length: hearts }, (_, index) => index);
    draw_tiles(ctx, box, hearts, every_tile, t);
    return;
  }

  const tenths = get_tenths(ratio);
  if (tenths !== null) {
    draw_tiles(ctx, box, 10, HEART_ORDER.slice(0, tenths), t);
    return;
  }

  const videos = round_ratio(ratio);
  const tiles = Math.max(2, Math.round(videos / get_tile_unit(videos)));
  draw_tiles(ctx, box, tiles, [Math.min(tiles - 1, Math.floor(tiles * 0.62))], t);
};

function draw_tiles(ctx: CanvasRenderingContext2D, box: Box, count: number, hearts: number[], t: number) {
  const columns = get_columns(count, box);
  const rows = Math.ceil(count / columns);
  const cell_w = box.w / columns;
  const cell_h = Math.min(cell_w * PHONE_SHAPE, box.h / rows);
  const first_y = box.y + (box.h - rows * cell_h) / 2;
  const gap = Math.max(0.6, cell_w * 0.06);
  const outline = get_outline_width(box.w);
  const get_center = (index: number) => ({
    x: box.x + ((index % columns) + 0.5) * cell_w,
    y: first_y + (Math.floor(index / columns) + 0.5) * cell_h,
  });

  for (let index = 0; index < count && index / count <= t * 1.25; index += 1) {
    const { x, y } = get_center(index);
    const [width, height] = [cell_w - gap * 2, cell_h - gap * 2];
    trace_round_rect(ctx, x - width / 2, y - height / 2, width, height, cell_w * 0.14);
    paint(ctx, PALETTE.tile, cell_w > box.w * 0.065 ? outline * 0.8 : 0);
  }
  if (t <= 0.8) return;

  const is_enlarged = hearts.length === 1 && cell_w < box.w * SMALL_TILE_WIDTH;
  const width = is_enlarged ? box.w * LONE_HEART_WIDTH : cell_w - gap * 2;
  const height = is_enlarged ? width * 1.5 : cell_h - gap * 2;
  const margin_x = width / 2 + outline;
  const margin_y = height / 2 + outline;
  const scale = 0.4 + 0.6 * ease_out((t - 0.8) * 5);

  for (const index of hearts) {
    const center = get_center(index);
    ctx.save();
    ctx.translate(
      clamp(center.x, box.x + margin_x, box.x + box.w - margin_x),
      clamp(center.y, box.y + margin_y, box.y + box.h - margin_y),
    );
    ctx.scale(scale, scale);
    trace_round_rect(ctx, -width / 2, -height / 2, width, height, width * 0.14);
    paint(ctx, PALETTE.ink, outline * 0.8);
    trace_heart(ctx, 0, 0, Math.min(width, height) * 0.66);
    paint(ctx, PALETTE.blush);
    ctx.restore();
  }
}

/** The number of columns that makes upright tiles as large as possible, preferably without a gap at the end. */
function get_columns(count: number, box: Box) {
  let best_columns = 0;
  let best_score = 0;
  for (let columns = 1; columns <= Math.min(count, MAX_COLUMNS); columns += 1) {
    const width = box.w / columns;
    const height = Math.min(width * PHONE_SHAPE, box.h / Math.ceil(count / columns));
    const is_upright = height >= width * 0.98;
    const score = width * height * (count % columns === 0 ? FULL_ROWS_BONUS : 1);
    if (is_upright && score > best_score) {
      best_score = score;
      best_columns = columns;
    }
  }
  return best_columns || Math.ceil(Math.sqrt((count * box.w) / box.h));
}
