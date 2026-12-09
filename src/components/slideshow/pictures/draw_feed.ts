import { fit_stack, get_block_unit, get_landmark } from "@/stores/story/number_text";
import {
  clamp,
  ease_out,
  follow_reading_direction,
  get_outline_width,
  paint,
  trace_round_rect,
  turn_back,
} from "./draw_helpers";
import { DRAW_LANDMARK } from "./landmarks";
import { PALETTE } from "./palette";

const BLOCK_COLORS = [PALETTE.paper, PALETTE.yellow, PALETTE.pink, PALETTE.blue, PALETTE.lime];
const START_ZOOM = 60;

/** All videos stacked as phone screens, next to a landmark at the same scale. The camera pulls back once. */
export const draw_feed = follow_reading_direction((ctx, { frame, box, text_bottom, stats, t }) => {
  const count = stats.watch?.count ?? 0;
  if (count === 0) return;

  const ground = box.y + box.h;
  const outline = get_outline_width(frame.w);
  const zoom = START_ZOOM ** (1 - ease_out(t));
  const landmark = get_landmark(count);
  const stack_height = fit_stack(landmark.share_of_stack, box.h, ground - (text_bottom ?? box.y));

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, frame.w, ground + 1);
  ctx.clip();

  const landmark_height = Math.max(frame.w * 0.036, stack_height * landmark.share_of_stack * zoom);
  ctx.save();
  ctx.translate(frame.w * 0.33, ground);
  turn_back(ctx);
  DRAW_LANDMARK[landmark.id](ctx, landmark_height, clamp(landmark_height * 0.016, 1.2, outline));
  ctx.restore();

  draw_stack(ctx, {
    x: frame.w * 0.7,
    width: frame.w * 0.24,
    ground,
    height: stack_height * zoom,
    visible_height: box.h * 3,
    block_height: (stack_height / (count / get_block_unit(count))) * zoom,
    outline,
  });
  ctx.restore();

  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, ground - outline / 2, frame.w, outline);
});

type Stack = {
  x: number;
  width: number;
  ground: number;
  height: number;
  visible_height: number;
  block_height: number;
  outline: number;
};

function draw_stack(
  ctx: CanvasRenderingContext2D,
  { x, width, ground, height, visible_height, block_height, outline }: Stack,
) {
  const trace_stack = () => trace_round_rect(ctx, x, ground - height, width, height + width, width * 0.16);

  trace_stack();
  ctx.save();
  ctx.clip();
  const drawn_height = Math.min(height, visible_height) + block_height;
  for (let index = 0; index * block_height < drawn_height; index += 1) {
    const top = ground - (index + 1) * block_height;
    ctx.fillStyle = BLOCK_COLORS[index % BLOCK_COLORS.length] ?? PALETTE.paper;
    ctx.fillRect(x, top, width, block_height + 0.5);
    if (block_height > 5) {
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(x, top, width, Math.min(outline * 0.6, block_height * 0.2));
    }
  }
  ctx.restore();

  trace_stack();
  paint(ctx, null, outline);
}
