import { is_rtl } from "@/i18n/texts";
import { PALETTE } from "./palette";
import { get_text_font } from "./picture_fonts";
import { Box, Draw_Picture, Picture_Input, Picture_Variant } from "./picture_types";

const EMOJI_FONTS = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

/** Where text starts on an image, 84 px from both sides. */
export const IMAGE_EDGE = 84;

const MIN_LABEL_SIZE = 14;

export const FULL_TURN = Math.PI * 2;

export function clamp(value: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

export function ease_out(value: number) {
  return 1 - (1 - clamp(value)) ** 3;
}

export function ease_in_out(value: number) {
  const part = clamp(value);
  return part * part * (3 - 2 * part);
}

export function get_outline_width(picture_width: number) {
  return Math.max(1.2, picture_width * 0.0088);
}

export function get_text_edge(variant: Picture_Variant, unit: number) {
  return variant === "image" ? IMAGE_EDGE : 24 * unit;
}

export function get_label_size(unit: number) {
  return Math.max(MIN_LABEL_SIZE, 15.5 * unit);
}

export function paint(
  ctx: CanvasRenderingContext2D,
  fill: string | null,
  outline_width = 0,
  outline: string = PALETTE.ink,
) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (outline_width > 0) {
    ctx.lineWidth = outline_width;
    ctx.strokeStyle = outline;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

export function trace_round_rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(radius, Math.abs(w) / 2, Math.abs(h) / 2)));
}

export function trace_circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, radius), 0, FULL_TURN);
}

export function trace_line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
}

/** A closed shape around the origin, with y pointing up and points given as parts of `width` and `height`. */
export function trace_shape(
  ctx: CanvasRenderingContext2D,
  points: readonly (readonly [x: number, y: number])[],
  height: number,
  width = height,
) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x * width, -y * height);
  ctx.closePath();
}

export function trace_heart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.42);
  ctx.bezierCurveTo(x - size * 0.75, y - size * 0.05, x - size * 0.5, y - size * 0.55, x, y - size * 0.2);
  ctx.bezierCurveTo(x + size * 0.5, y - size * 0.55, x + size * 0.75, y - size * 0.05, x, y + size * 0.42);
  ctx.closePath();
}

/**
 * For everything with an order or a place beside the text: draws it mirrored where people read from right to left, so `x`
 * always counts from the side where reading starts. `draw_text` and `turn_back` keep things readable in it.
 */
export function draw_in_reading_direction(ctx: CanvasRenderingContext2D, width: number, draw: () => void) {
  ctx.save();
  if (is_rtl()) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  draw();
  ctx.restore();
}

/** Works because boxes have the same space on both sides. */
export function follow_reading_direction(draw: Draw_Picture): Draw_Picture {
  return (ctx, input) => draw_in_reading_direction(ctx, input.frame.w, () => draw(ctx, input));
}

/** At the origin: what comes next is drawn the right way round, also in a mirrored picture. */
export function turn_back(ctx: CanvasRenderingContext2D) {
  if (ctx.getTransform().a < 0) ctx.scale(-1, 1);
}

/** Text only goes on a canvas through this: one that isn't in the page doesn't know the page's direction. */
export function draw_text(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: "start" | "center" | "end" = "start",
) {
  ctx.save();
  ctx.translate(x, y);
  turn_back(ctx);
  ctx.direction = is_rtl() ? "rtl" : "ltr";
  ctx.textAlign = align;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function mix(from: number, to: number, share: number) {
  return from + (to - from) * share;
}

/** Where the picture is while it makes room for speech bubbles. */
export function get_moved_box({ box, room }: Picture_Input): Box {
  if (!room) return box;
  const { box: goal, moved } = room;
  return {
    x: mix(box.x, goal.x, moved),
    y: mix(box.y, goal.y, moved),
    w: mix(box.w, goal.w, moved),
    h: mix(box.h, goal.h, moved),
  };
}

type Label_Options = { size: number; color?: string; align?: "start" | "center" | "end" };

export function draw_label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  { size, color = PALETTE.ink, align }: Label_Options,
) {
  ctx.font = get_text_font(size, 600);
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  draw_text(ctx, text, x, y, align);
}

export function measure_labels(ctx: CanvasRenderingContext2D, labels: string[], size: number) {
  ctx.font = get_text_font(size, 600);
  return Math.max(0, ...labels.map((label) => ctx.measureText(label).width));
}

/** From the highest to the lowest mark of all labels. */
export function measure_label_height(ctx: CanvasRenderingContext2D, labels: string[], size: number) {
  ctx.font = get_text_font(size, 600);
  const { actualBoundingBoxAscent, actualBoundingBoxDescent } = ctx.measureText(labels.join(" "));
  return actualBoundingBoxAscent + actualBoundingBoxDescent;
}

/** `size`, or smaller when the longest label needs it. */
export function fit_labels(ctx: CanvasRenderingContext2D, labels: string[], size: number, max_width: number) {
  return size * Math.min(1, max_width / Math.max(1, measure_labels(ctx, labels, size)));
}

export function cut_text(ctx: CanvasRenderingContext2D, text: string, max_width: number) {
  if (ctx.measureText(text).width <= max_width) return text;
  const characters = Array.from(text);
  while (characters.length > 1 && ctx.measureText(`${characters.join("")}…`).width > max_width) characters.pop();
  return `${characters.join("").trimEnd()}…`;
}

const emoji_cache = new Map<string, HTMLCanvasElement>();

/**
 * An emoji centred on a point. Each one is drawn once and then scaled as a picture, because drawing a large emoji as
 * text takes long enough to drop frames while it grows.
 */
export function draw_emoji(
  ctx: CanvasRenderingContext2D,
  emoji: string,
  x: number,
  y: number,
  size: number,
  scale = 1,
) {
  const { a, b } = ctx.getTransform();
  const picture = get_emoji_picture(emoji, size * Math.ceil(Math.hypot(a, b)));
  const side = size * scale * EMOJI_MARGIN;
  ctx.drawImage(picture, x - side / 2, y - side / 2, side, side);
}

const EMOJI_MARGIN = 1.4;
/** Phones limit the memory of all canvases together. */
const MAX_EMOJI_PICTURES = 16;

function get_emoji_picture(emoji: string, size: number) {
  const pixels = Math.ceil(size);
  const key = `${emoji} ${pixels}`;
  const cached = emoji_cache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(pixels * EMOJI_MARGIN);
  canvas.height = canvas.width;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.font = `${pixels}px ${EMOJI_FONTS}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(emoji, canvas.width / 2, canvas.height / 2);
  }
  for (const [old_key, old_canvas] of emoji_cache) {
    if (emoji_cache.size < MAX_EMOJI_PICTURES) break;
    old_canvas.width = 0;
    emoji_cache.delete(old_key);
  }
  emoji_cache.set(key, canvas);
  return canvas;
}

type Size = { w: number; h: number };

/** Everything below a wavy line. `wave` picks its shape. */
export function trace_ground(ctx: CanvasRenderingContext2D, frame: Size, y: number, wave: number, amplitude: number) {
  const margin = frame.w * 0.1;
  ctx.beginPath();
  ctx.moveTo(-margin, y);
  for (let x = -margin; x <= frame.w + margin; x += frame.w / 40) {
    ctx.lineTo(x, y + get_wave(x, frame, wave) * amplitude);
  }
  ctx.lineTo(frame.w + margin, frame.h + margin);
  ctx.lineTo(-margin, frame.h + margin);
  ctx.closePath();
}

/** The wavy line's height at `x`, from -1 to 1. */
export function get_wave(x: number, frame: Size, wave: number) {
  return Math.sin((x / frame.w) * (5 + wave * 1.7) + wave * 2);
}
