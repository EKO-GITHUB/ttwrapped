import { Landmark_Id } from "@/stores/story/number_text";
import { paint, trace_circle, trace_line, trace_round_rect, trace_shape } from "./draw_helpers";
import { PALETTE } from "./palette";

type Draw_Landmark = (ctx: CanvasRenderingContext2D, height: number, outline: number) => void;

/** Each one stands on the origin and is `height` tall. */
export const DRAW_LANDMARK: Record<Landmark_Id, Draw_Landmark> = {
  door: draw_door,
  giraffe: draw_giraffe,
  statue_of_liberty: draw_statue_of_liberty,
  eiffel_tower: draw_eiffel_tower,
  mount_everest: draw_mount_everest,
};

function draw_door(ctx: CanvasRenderingContext2D, height: number, outline: number) {
  trace_round_rect(ctx, -0.24 * height, -height, 0.48 * height, height, 0.02 * height);
  paint(ctx, PALETTE.orange, outline);
  for (const top of [0.9, 0.46]) {
    trace_round_rect(ctx, -0.15 * height, -top * height, 0.3 * height, 0.34 * height, 0.02 * height);
    paint(ctx, PALETTE.yellow, outline * 0.8);
  }
  trace_circle(ctx, 0.195 * height, -0.5 * height, 0.025 * height);
  paint(ctx, PALETTE.paper, outline * 0.7);
}

function draw_giraffe(ctx: CanvasRenderingContext2D, height: number, outline: number) {
  const trace_part = (x: number, top: number, w: number, h: number, radius = 0.02) =>
    trace_round_rect(ctx, x * height, -top * height, w * height, h * height, radius * height);

  for (const x of [-0.16, -0.07, 0.1, 0.18]) {
    trace_part(x, 0.4, 0.06, 0.4);
    paint(ctx, PALETTE.yellow, outline);
  }
  trace_part(-0.18, 0.56, 0.44, 0.24, 0.1);
  paint(ctx, PALETTE.yellow, outline);
  trace_shape(
    ctx,
    [
      [0.12, 0.5],
      [0.24, 0.94],
      [0.33, 0.94],
      [0.26, 0.42],
    ],
    height,
  );
  paint(ctx, PALETTE.yellow, outline);
  trace_part(0.22, 1, 0.22, 0.1, 0.05);
  paint(ctx, PALETTE.yellow, outline);

  for (const [x, y] of [
    [-0.1, 0.48],
    [0.02, 0.44],
    [0.13, 0.5],
    [0.21, 0.62],
    [0.24, 0.76],
  ] as const) {
    trace_circle(ctx, x * height, -y * height, 0.03 * height);
    paint(ctx, PALETTE.orange);
  }
}

function draw_statue_of_liberty(ctx: CanvasRenderingContext2D, height: number, outline: number) {
  const draw_part = (points: readonly (readonly [number, number])[], fill: string) => {
    trace_shape(ctx, points, height);
    paint(ctx, fill, outline);
  };

  draw_part(
    [
      [-0.2, 0],
      [-0.17, 0.12],
      [0.17, 0.12],
      [0.2, 0],
    ],
    PALETTE.orange,
  );
  draw_part(
    [
      [-0.12, 0.12],
      [-0.09, 0.46],
      [0.09, 0.46],
      [0.12, 0.12],
    ],
    PALETTE.yellow,
  );
  draw_part(
    [
      [-0.055, 0.7],
      [-0.1, 0.95],
      [-0.065, 0.955],
      [0, 0.74],
    ],
    PALETTE.teal,
  );
  draw_part(
    [
      [-0.09, 0.46],
      [-0.06, 0.74],
      [0.055, 0.74],
      [0.1, 0.46],
    ],
    PALETTE.teal,
  );
  trace_round_rect(ctx, 0.03 * height, -0.67 * height, 0.07 * height, 0.1 * height, 0.01 * height);
  paint(ctx, PALETTE.paper, outline * 0.8);

  for (const angle of [-0.9, -0.45, 0, 0.45, 0.9]) {
    const [x, y] = [Math.sin(angle) * height, Math.cos(angle) * height];
    trace_line(ctx, x * 0.03, -0.8 * height - y * 0.03, x * 0.075, -0.8 * height - y * 0.075);
    paint(ctx, null, outline * 1.2);
  }
  trace_circle(ctx, 0, -0.785 * height, 0.042 * height);
  paint(ctx, PALETTE.teal, outline);
  trace_circle(ctx, -0.084 * height, -0.972 * height, 0.028 * height);
  paint(ctx, PALETTE.red, outline * 0.8);
}

function draw_eiffel_tower(ctx: CanvasRenderingContext2D, height: number, outline: number) {
  ctx.beginPath();
  ctx.moveTo(-0.2 * height, 0);
  ctx.quadraticCurveTo(-0.05 * height, -0.36 * height, -0.02 * height, -0.9 * height);
  ctx.lineTo(0, -height);
  ctx.lineTo(0.02 * height, -0.9 * height);
  ctx.quadraticCurveTo(0.05 * height, -0.36 * height, 0.2 * height, 0);
  ctx.lineTo(0.12 * height, 0);
  ctx.arc(0, 0, 0.11 * height, 0, Math.PI, true);
  ctx.closePath();
  paint(ctx, PALETTE.orange, outline);

  for (const [bottom, half_width] of [
    [0.19, 0.15],
    [0.38, 0.095],
    [0.88, 0.04],
  ] as const) {
    trace_round_rect(
      ctx,
      -half_width * height,
      -(bottom + 0.03) * height,
      half_width * 2 * height,
      0.035 * height,
      0.01 * height,
    );
    paint(ctx, PALETTE.yellow, outline);
  }
}

function draw_mount_everest(ctx: CanvasRenderingContext2D, height: number, outline: number) {
  trace_shape(
    ctx,
    [
      [-1.3, 0],
      [-0.75, 0.55],
      [-0.55, 0.45],
      [0, 1],
      [0.3, 0.6],
      [0.5, 0.72],
      [1.2, 0],
    ],
    height,
  );
  paint(ctx, PALETTE.purple, outline);
  trace_shape(
    ctx,
    [
      [0, 1],
      [-0.28, 0.72],
      [-0.16, 0.66],
      [-0.06, 0.76],
      [0.06, 0.62],
      [0.2, 0.73],
    ],
    height,
  );
  paint(ctx, PALETTE.paper, outline);
}
