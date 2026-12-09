import { has_favorite_emoji } from "@/stores/story/slide_copy";
import { Comment_Facts } from "@/stores/story/story_types";
import {
  FULL_TURN,
  draw_emoji,
  ease_out,
  follow_reading_direction,
  get_moved_box,
  get_outline_width,
  mix,
  paint,
} from "./draw_helpers";
import { PALETTE } from "./palette";
import { Box, Draw_Picture } from "./picture_types";

type Bubble = { glyph: string; radius: number; x: number; y: number };
type Placed_Bubble = Bubble & { is_tail_left: boolean };

const LARGEST_RADIUS = 100;
const SMALLEST_RADIUS = 20;
const GAP = 5;
const TAIL_LENGTH = 1.14;

const COMMENT_COLORS = [PALETTE.paper, PALETTE.yellow, PALETTE.blush, PALETTE.aqua];
const SHORTEST_COMMENT = 0.17;
/** Characters. The longest comment fills the width unless it is shorter than this. */
const MIN_LONGEST = 30;

/** Speech bubbles: the most used emoji, or the latest comments for people who hardly use any. */
export const draw_comments: Draw_Picture = (ctx, input) => {
  const { comments } = input.stats;
  if (!comments) return;
  if (has_favorite_emoji(comments)) draw_emoji_bubbles(ctx, input);
  else draw_latest_comments(ctx, input);
};

/** One bubble for each comment, as wide as the comment is long, with the latest at the bottom. */
const draw_latest_comments = follow_reading_direction((ctx, input) => {
  const { stats, t } = input;
  const box = get_moved_box(input);
  const lengths = stats.comments?.latest_lengths ?? [];
  const row = Math.min(box.h / lengths.length, box.w * 0.15);
  const height = row * 0.66;
  const top = box.y + box.h - row * lengths.length;
  const outline = get_outline_width(box.w);
  const longest = Math.max(MIN_LONGEST, ...lengths);

  for (const [index, length] of lengths.entries()) {
    const growth = ease_out(t * 2 - index / lengths.length);
    if (growth <= 0) continue;
    const share = Math.max(SHORTEST_COMMENT, length / longest);
    const y = top + index * row;
    const x = box.x + outline;
    trace_comment(ctx, x, y, Math.max(height, (box.w - outline * 2) * share * growth), height);
    paint(ctx, COMMENT_COLORS[index % COMMENT_COLORS.length]!, outline);
  }
});

function trace_comment(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  const radius = height * 0.45;
  const [right, bottom] = [x + width, y + height];
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(right, y, right, bottom, radius);
  ctx.arcTo(right, bottom, x, bottom, radius);
  ctx.lineTo(x + radius * 1.7, bottom);
  ctx.lineTo(x + radius * 0.5, bottom + height * 0.26);
  ctx.lineTo(x + radius * 0.6, bottom - radius * 0.1);
  ctx.arcTo(x, bottom, x, y, radius);
  ctx.arcTo(x, y, right, y, radius);
  ctx.closePath();
}

/** The area of a bubble is the number of comments with its emoji. */
const draw_emoji_bubbles: Draw_Picture = (ctx, { box, room, stats, t }) => {
  const emoji = stats.comments?.emoji ?? [];
  const outline = get_outline_width(box.w);
  const bubbles = place_bubbles(emoji, box, outline);
  // Another box can have them in another order, so each one moves from its place to its new place.
  const goals = room ? place_bubbles(emoji, room.box, outline) : bubbles;
  const moved = room?.moved ?? 0;

  for (const [index, bubble] of bubbles.entries()) {
    const goal = goals[index] ?? bubble;
    const growth = ease_out(t * 1.6 - index * 0.12);
    if (growth <= 0) continue;
    const full_radius = mix(bubble.radius, goal.radius, moved);
    const radius = full_radius * growth;
    const x = mix(bubble.x, goal.x, moved);
    const y = mix(bubble.y, goal.y, moved);
    const drawn_radius = moved === 1 ? goal.radius : bubble.radius;
    trace_bubble(ctx, x, y, radius, (moved < 0.5 ? bubble : goal).is_tail_left);
    paint(ctx, PALETTE.paper, outline);
    draw_emoji(ctx, bubble.glyph, x, y + radius * 0.07, drawn_radius * 1.12, radius / drawn_radius);
  }
};

function place_bubbles(emoji: Comment_Facts["emoji"], box: Box, outline: number): Placed_Bubble[] {
  const bubbles = gather_bubbles(emoji, box);
  if (bubbles.length === 0) return [];
  const { scale, to_x, to_y } = fit_bubbles(bubbles, box, outline);
  return bubbles.map(({ glyph, radius, x, y }) => ({
    glyph,
    radius: radius * scale,
    x: to_x(x),
    y: to_y(y),
    is_tail_left: x < -10,
  }));
}

/** Puts each bubble as close to the middle as it fits without touching another, in a shape like the box. */
function gather_bubbles(emoji: Comment_Facts["emoji"], box: Box): Bubble[] {
  const most = emoji[0]?.comments ?? 1;
  const bubbles: Bubble[] = [];

  for (const [index, { glyph, comments }] of emoji.entries()) {
    const radius = Math.max(SMALLEST_RADIUS, LARGEST_RADIUS * Math.sqrt(comments / most));
    let best = { x: 0, y: 0, distance: index === 0 ? 0 : Infinity };

    for (const neighbour of bubbles) {
      const reach = neighbour.radius + radius + GAP;
      for (let angle = 0; angle < FULL_TURN; angle += 0.09) {
        const x = neighbour.x + Math.cos(angle) * reach;
        const y = neighbour.y + Math.sin(angle) * reach;
        const is_free = bubbles.every(
          (other) => Math.hypot(other.x - x, other.y - y) >= other.radius + radius + GAP - 0.5,
        );
        const distance = Math.hypot(x * (box.h / box.w) * 1.05, y) + (index === 1 ? y * 0.8 : 0);
        if (is_free && distance < best.distance) best = { x, y, distance };
      }
    }
    bubbles.push({ glyph, radius, x: best.x, y: best.y });
  }
  return bubbles;
}

function fit_bubbles(bubbles: Bubble[], box: Box, outline: number) {
  const left = Math.min(...bubbles.map((bubble) => bubble.x - bubble.radius));
  const right = Math.max(...bubbles.map((bubble) => bubble.x + bubble.radius));
  const top = Math.min(...bubbles.map((bubble) => bubble.y - bubble.radius));
  const bottom = Math.max(...bubbles.map((bubble) => bubble.y + bubble.radius * TAIL_LENGTH));
  const scale = Math.min(
    (box.w - outline * 2) / (right - left),
    (box.h - outline * 2) / (bottom - top),
    (box.w * 0.46) / LARGEST_RADIUS,
  );
  return {
    scale,
    to_x: (x: number) => box.x + box.w / 2 + (x - (left + right) / 2) * scale,
    to_y: (y: number) => box.y + box.h / 2 + (y - (top + bottom) / 2) * scale,
  };
}

function trace_bubble(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, is_tail_left: boolean) {
  const [start, end] = is_tail_left ? [Math.PI - 0.6, Math.PI * 3 - 1.1] : [1.1, FULL_TURN + 0.6];
  ctx.beginPath();
  ctx.arc(x, y, radius, start, end);
  ctx.lineTo(x + (is_tail_left ? -1 : 1) * radius * 0.86, y + radius * 1.1);
  ctx.closePath();
}
