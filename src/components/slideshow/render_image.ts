import { draw_character_fan, fit_rays, has_rays } from "@/components/slideshow/pictures/draw_character";
import {
  IMAGE_EDGE,
  clamp,
  get_outline_width,
  paint,
  trace_ground,
  trace_round_rect,
} from "@/components/slideshow/pictures/draw_helpers";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { get_headline_font, get_text_font, load_story_fonts } from "@/components/slideshow/pictures/picture_fonts";
import { Box } from "@/components/slideshow/pictures/picture_types";
import { SLIDE_REGISTRY } from "@/components/slideshow/slide_registry";
import { Slide_Id } from "@/stores/slide_sources";
import { CHARACTERS, Character_Id, get_art_url } from "@/stores/story/characters";
import { keep_numbers_together } from "@/stores/story/story_text";
import { Card_Fact, Character_Copy, Scroll_Title_Copy, Slide_Copy, Story_Stats } from "@/stores/story/story_types";

export const IMAGE_WIDTH = 1080;
export const IMAGE_HEIGHT = 1920;

const SITE = "ttwrapped.com";
const UNIT = 2.5;
const COLUMN_WIDTH = IMAGE_WIDTH - IMAGE_EDGE * 2;

/** Everything that matters lies between these, since Instagram cuts 285 px from both ends of a picture in the feed. */
const CONTENT_TOP = 290;
const CONTENT_BOTTOM = 1452;
const FOOTER_BASELINE = 1520;

const TEXT_SIZE = 56;
const NOTE_SIZE = 40;
const FOOTER_SIZE = 34;
const LINE_HEIGHT = 1.28;

const COVER_BAR_BOTTOM = 230;
const PICTURE_GAP = 12 * UNIT;
/** Below the layers of `age`: the rock with the fossil and the text to its right. */
const ROCK_HEIGHT = 104 * UNIT;
const FOSSIL_ROOM = 56 * UNIT;

export type Slide_Image = {
  id: Slide_Id;
  /** The slide's copy in the "me" voice. */
  copy: Slide_Copy;
  stats: Story_Stats;
  /** The character's picture; only the last slide needs it. */
  art?: CanvasImageSource;
  /** The line at the lower left. */
  footer: string;
};

export type Card_Image = {
  stats: Story_Stats;
  scroll_title: Scroll_Title_Copy | null;
  character: Character_Copy;
  /** The character's fact often contains a total. */
  show_fact: boolean;
  /** At most four. */
  facts: Card_Fact[];
  art?: CanvasImageSource;
  footer: string;
};

export type Tile_Image = { id: Slide_Id; stats: Story_Stats; art?: CanvasImageSource; w: number; h: number };

export async function render_slide_image(image: Slide_Image): Promise<Blob> {
  await wait_for_fonts();
  return to_png((ctx) => draw_slide_image(ctx, image));
}

export async function render_card_image(card: Card_Image): Promise<Blob> {
  await wait_for_fonts();
  return to_png((ctx) => draw_card_image(ctx, card));
}

/** A font that can't be loaded costs the look of a picture, not the picture. */
function wait_for_fonts() {
  return load_story_fonts().catch(() => undefined);
}

const character_art = new Map<Character_Id, Promise<HTMLImageElement>>();

/** Asks for every animal at once, so the server can't tell which one somebody got. */
export function load_character_art(id: Character_Id): Promise<HTMLImageElement> {
  for (const other of Object.keys(CHARACTERS) as Character_Id[]) void load_art(other).catch(() => undefined);
  return load_art(id);
}

function load_art(id: Character_Id): Promise<HTMLImageElement> {
  const known = character_art.get(id);
  if (known) return known;

  const loaded = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      character_art.delete(id);
      reject(new Error("The animal couldn't be loaded"));
    };
    image.src = get_art_url(id);
  });
  character_art.set(id, loaded);
  return loaded;
}

/** A slide as a picture to share: the same drawing, with its text laid out on the canvas. Fonts must be loaded. */
export function draw_slide_image(ctx: CanvasRenderingContext2D, { id, copy, stats, art, footer }: Slide_Image) {
  const definition = SLIDE_REGISTRY[id];
  const color = PALETTE[definition.text];
  const has_rock = id === "age" && copy.below !== undefined;
  const text_width = definition.layout === "overlay" ? IMAGE_WIDTH * 0.66 - IMAGE_EDGE : COLUMN_WIDTH;

  const headline_size = fit_headline(ctx, copy.headline, text_width, definition.max_headline * UNIT);
  const upper: Line[] = [
    ...(copy.kicker ? wrap_text(ctx, copy.kicker, { size: TEXT_SIZE, color, width: text_width }) : []),
    {
      text: copy.headline,
      font: get_headline_font(headline_size),
      color,
      x: IMAGE_EDGE,
      height: headline_size * 1.08,
      baseline: headline_size * 0.84,
    },
    ...copy.sentences.flatMap((text) => wrap_text(ctx, text, { size: TEXT_SIZE, color, width: text_width })),
  ];
  const lower: Line[] = has_rock
    ? (copy.below ?? []).flatMap((text) =>
        wrap_text(ctx, text, {
          size: NOTE_SIZE * 1.08,
          color: PALETTE.paper,
          width: COLUMN_WIDTH - FOSSIL_ROOM,
          x: IMAGE_EDGE + FOSSIL_ROOM,
        }),
      )
    : [
        ...(copy.below ?? []).flatMap((text) => wrap_text(ctx, text, { size: TEXT_SIZE, color })),
        ...(copy.note ? add_space_above(wrap_text(ctx, copy.note, { size: NOTE_SIZE, color }), 5 * UNIT) : []),
      ];

  const x = definition.box_padding === 0 ? 0 : IMAGE_EDGE;
  const place = { x, w: IMAGE_WIDTH - x * 2 };
  let upper_top = CONTENT_TOP;
  let lower_top = CONTENT_BOTTOM - get_height(lower);
  let box: Box;

  if (definition.layout === "bottom") {
    upper_top = lower_top - (lower.length > 0 ? 4 * UNIT : 0) - get_height(upper);
    const top = id === "cover" ? COVER_BAR_BOTTOM : CONTENT_TOP;
    box = { ...place, y: top, h: upper_top - PICTURE_GAP * 1.4 - top };
  } else if (definition.layout === "overlay") {
    box = { ...place, y: CONTENT_TOP, h: lower_top - PICTURE_GAP - CONTENT_TOP };
  } else {
    const top = CONTENT_TOP + get_height(upper) + PICTURE_GAP;
    box = { ...place, y: top, h: lower_top - PICTURE_GAP - top };
    if (has_rock) {
      box.h = CONTENT_BOTTOM - ROCK_HEIGHT - top;
      lower_top = CONTENT_BOTTOM - ROCK_HEIGHT / 2 - get_height(lower) / 2;
    }
  }

  ctx.fillStyle = definition.ground;
  ctx.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
  definition.draw(ctx, {
    frame: { w: IMAGE_WIDTH, h: IMAGE_HEIGHT },
    box,
    unit: UNIT,
    stats,
    labels: copy.labels ?? [],
    t: 1,
    variant: "image",
    art,
  });
  draw_lines(ctx, upper, upper_top);
  draw_lines(ctx, lower, lower_top);
  draw_footer(ctx, footer, PALETTE[definition.footer], FOOTER_BASELINE);
}

const CARD_FACT_COLORS = [PALETTE.yellow, PALETTE.sky, PALETTE.blush, PALETTE.lilac];
/** Most emoji are yellow. */
const EMOJI_FACT_COLOR = PALETTE.lilac;
const CARD_FOOTER_BASELINE = 1606;
const CARD_FACT_HEIGHT = 158;
const CARD_FACT_GAP = 20;
const CARD_EDGE = 60;
const CARD_TEXT_SIZE = 48;
/** Layers below the footer, where Instagram cuts the picture or covers it with buttons. */
const CARD_GROUND_COLORS = [PALETTE.blue, PALETTE.aqua, PALETTE.yellow, PALETTE.teal];
const CARD_GROUND_TOP = 1672;
/** The face may start here; only rays may reach further up. */
const FACE_TOP = 292;

/** The card people share: the animal under a fan of their weeks, their scroll title and up to four facts. Fonts must be loaded. */
export function draw_card_image(
  ctx: CanvasRenderingContext2D,
  { stats, scroll_title, character, show_fact, facts, art, footer }: Card_Image,
) {
  const rows = to_fact_rows(facts);
  const facts_height = rows.length * (CARD_FACT_HEIGHT + CARD_FACT_GAP);
  const floor = CARD_FOOTER_BASELINE - 76 - facts_height - (rows.length > 0 ? 24 : 0);
  const headline = scroll_title?.title ?? character.name;
  const bold_lines = [
    ...(scroll_title ? [`${character.name}: ${scroll_title.habits.join(", ")}`] : []),
    ...(show_fact ? split_long_line(ctx, character.fact, CARD_TEXT_SIZE) : []),
  ];
  const text_lines = [...bold_lines, character.line];
  const text_height = 22 + 60 * text_lines.length;
  const name_size = fit_headline(ctx, headline, COLUMN_WIDTH, 176);
  const name_baseline = floor - 44 - text_height;

  ctx.fillStyle = PALETTE.pink;
  ctx.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, floor, IMAGE_WIDTH, IMAGE_HEIGHT - floor);
  for (const [index, color] of CARD_GROUND_COLORS.entries()) {
    trace_ground(ctx, { w: IMAGE_WIDTH, h: IMAGE_HEIGHT }, CARD_GROUND_TOP + index * 66, index + 1, 14);
    paint(ctx, color, get_outline_width(IMAGE_WIDTH));
  }

  const disc_bottom = name_baseline - name_size * 0.74 - 34;
  const disc_radius = clamp((disc_bottom - FACE_TOP) / 2, 200, has_rays(stats.buckets) ? 350 : 430);
  const disc_y = disc_bottom - disc_radius;
  draw_character_fan(ctx, {
    x: IMAGE_WIDTH / 2,
    y: disc_y,
    disc_radius,
    ray_length: fit_rays(stats.buckets, disc_radius, { side: IMAGE_WIDTH / 2 - 24, top: disc_y - 24 }),
    buckets: stats.buckets,
    art,
    t: 1,
  });

  draw_centered(ctx, headline, name_baseline, get_headline_font(name_size));
  for (const [index, text] of text_lines.entries()) {
    const size = fit_text(ctx, text, COLUMN_WIDTH, CARD_TEXT_SIZE);
    draw_centered(
      ctx,
      text,
      name_baseline + 86 + index * 60,
      get_text_font(size, index < bold_lines.length ? 600 : 500),
    );
  }

  const first_top = floor + 44;
  for (const [row_index, row] of rows.entries()) {
    const width = (IMAGE_WIDTH - CARD_EDGE * 2 - CARD_FACT_GAP * (row.length - 1)) / row.length;
    for (const [column, { fact, color }] of row.entries()) {
      draw_card_fact(ctx, fact, color, {
        x: CARD_EDGE + column * (width + CARD_FACT_GAP),
        y: first_top + row_index * (CARD_FACT_HEIGHT + CARD_FACT_GAP),
        w: width,
        h: CARD_FACT_HEIGHT,
      });
    }
  }
  draw_footer(ctx, footer, PALETTE.paper, CARD_FOOTER_BASELINE);
}

/** A slide's picture without text, for the overview after the story. */
export function draw_tile(ctx: CanvasRenderingContext2D, { id, stats, art, w, h }: Tile_Image) {
  const { ground, draw } = SLIDE_REGISTRY[id];
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
  draw(ctx, {
    frame: { w, h },
    box: get_tile_box(id, w, h),
    unit: w / 300,
    stats,
    labels: [],
    t: 1,
    variant: "tile",
    art,
  });
}

function get_tile_box(id: Slide_Id, w: number, h: number): Box {
  if (id === "cover") return { x: 0, y: 0, w, h: h * 0.82 };
  if (id === "feed") return { x: 0, y: h * 0.08, w, h: h * 0.82 };
  if (id === "age") return { x: 0, y: h * 0.13, w, h: h * 0.72 };
  return { x: w * 0.08, y: h * 0.08, w: w * 0.84, h: h * 0.84 };
}

async function to_png(draw: (ctx: CanvasRenderingContext2D) => void): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_WIDTH;
  canvas.height = IMAGE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't draw images");
  draw(ctx);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The image couldn't be created");
  return blob;
}

type Line = { text: string; font: string; color: string; x: number; height: number; baseline: number };

type Text_Style = { size: number; color: string; width?: number; x?: number };

function wrap_text(
  ctx: CanvasRenderingContext2D,
  text: string,
  { size, color, width = COLUMN_WIDTH, x = IMAGE_EDGE }: Text_Style,
): Line[] {
  const font = get_text_font(size, 500);
  ctx.font = font;

  const lines: string[] = [];
  let line = "";
  for (const word of keep_numbers_together(text).split(" ")) {
    const longer = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(longer).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  lines.push(line);
  return lines.map((part) => ({ text: part, font, color, x, height: size * LINE_HEIGHT, baseline: size * 0.98 }));
}

/** Two lines of about the same length for what would have to be much smaller to fit on one. */
function split_long_line(ctx: CanvasRenderingContext2D, text: string, size: number): string[] {
  if (fit_text(ctx, text, COLUMN_WIDTH, size) > size * 0.85) return [text];
  ctx.font = get_text_font(size, 500);
  const width = ctx.measureText(text).width * 0.58;
  return wrap_text(ctx, text, { size, color: PALETTE.ink, width }).map((line) => line.text);
}

function add_space_above([first, ...rest]: Line[], space: number): Line[] {
  return first ? [{ ...first, height: first.height + space, baseline: first.baseline + space }, ...rest] : [];
}

function get_height(lines: Line[]) {
  return lines.reduce((total, line) => total + line.height, 0);
}

function draw_lines(ctx: CanvasRenderingContext2D, lines: Line[], top: number) {
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let y = top;
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, line.x, y + line.baseline);
    y += line.height;
  }
}

function draw_centered(ctx: CanvasRenderingContext2D, text: string, baseline: number, font: string) {
  ctx.font = font;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, IMAGE_WIDTH / 2, baseline);
}

function draw_footer(ctx: CanvasRenderingContext2D, text: string, color: string, baseline: number) {
  ctx.font = get_text_font(FOOTER_SIZE, 600);
  const room = COLUMN_WIDTH - ctx.measureText(SITE).width - FOOTER_SIZE;
  ctx.font = get_text_font(fit_text(ctx, text, room, FOOTER_SIZE), 600);
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText(text, IMAGE_EDGE, baseline);
  ctx.font = get_text_font(FOOTER_SIZE, 600);
  ctx.textAlign = "right";
  ctx.fillText(SITE, IMAGE_WIDTH - IMAGE_EDGE, baseline);
}

/** Two facts in a row; one alone gets the whole width. */
function to_fact_rows(facts: Card_Fact[]) {
  const colors = CARD_FACT_COLORS.values();
  const colored = facts.slice(0, CARD_FACT_COLORS.length).map((fact) => {
    const is_emoji = !/[\p{L}\p{N}]/u.test(fact.value);
    return { fact, color: is_emoji ? EMOJI_FACT_COLOR : colors.next().value! };
  });
  return [colored.slice(0, 2), colored.slice(2)].filter((row) => row.length > 0);
}

function draw_card_fact(ctx: CanvasRenderingContext2D, { value, label }: Card_Fact, color: string, box: Box) {
  const padding = 30;
  trace_round_rect(ctx, box.x, box.y, box.w, box.h, 26);
  paint(ctx, color);

  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = get_headline_font(fit_headline(ctx, value, box.w - padding * 2, 92));
  // Emoji have wide empty sides, so what is visible lines up with the label, not the start of the glyph.
  ctx.fillText(value, box.x + padding + ctx.measureText(value).actualBoundingBoxLeft, box.y + 88);
  ctx.font = get_text_font(fit_text(ctx, label, box.w - padding * 2, 35), 600);
  ctx.fillText(label, box.x + padding, box.y + 134);
}

function fit_headline(ctx: CanvasRenderingContext2D, text: string, width: number, max_size: number) {
  ctx.font = get_headline_font(100);
  return Math.min(max_size, (width * 0.985 * 100) / Math.max(1, ctx.measureText(text).width));
}

function fit_text(ctx: CanvasRenderingContext2D, text: string, width: number, max_size: number) {
  ctx.font = get_text_font(max_size, 600);
  return Math.min(max_size, (max_size * width) / Math.max(1, ctx.measureText(text).width));
}
