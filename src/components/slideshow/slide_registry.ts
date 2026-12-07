import { draw_again } from "@/components/slideshow/pictures/draw_again";
import { draw_age } from "@/components/slideshow/pictures/draw_age";
import { draw_character } from "@/components/slideshow/pictures/draw_character";
import { draw_chats } from "@/components/slideshow/pictures/draw_chats";
import { draw_comments } from "@/components/slideshow/pictures/draw_comments";
import { draw_cover } from "@/components/slideshow/pictures/draw_cover";
import { draw_crowd } from "@/components/slideshow/pictures/draw_crowd";
import { draw_day } from "@/components/slideshow/pictures/draw_day";
import { draw_days } from "@/components/slideshow/pictures/draw_days";
import { draw_feed } from "@/components/slideshow/pictures/draw_feed";
import { draw_hours } from "@/components/slideshow/pictures/draw_hours";
import { draw_likes } from "@/components/slideshow/pictures/draw_likes";
import { draw_searches } from "@/components/slideshow/pictures/draw_searches";
import { draw_time } from "@/components/slideshow/pictures/draw_time";
import { draw_title } from "@/components/slideshow/pictures/draw_title";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { Draw_Picture } from "@/components/slideshow/pictures/picture_types";
import { Slide_Id } from "@/stores/slide_sources";

type Text_Color = "ink" | "paper";

export type Slide_Definition = {
  ground: string;
  text: Text_Color;
  /** Progress bar and buttons at the top. */
  controls: Text_Color;
  /** The line at the bottom of the image. */
  footer: Text_Color;
  /** Text above the picture, below it, or on top of the side where reading starts. */
  layout: "top" | "bottom" | "overlay";
  /** In px on a 390 px phone. */
  max_headline: number;
  /** Space left and right of the picture, in px on a 390 px phone; 0 runs to the edges. */
  box_padding: number;
  draw: Draw_Picture;
};

const IN_INK = { text: "ink", controls: "ink", footer: "ink" } as const;
const IN_PAPER = { text: "paper", controls: "paper", footer: "paper" } as const;

export const SLIDE_REGISTRY: Record<Slide_Id, Slide_Definition> = {
  cover: {
    ...IN_INK,
    ground: PALETTE.yellow,
    controls: "paper",
    layout: "bottom",
    max_headline: 88,
    box_padding: 0,
    draw: draw_cover,
  },
  feed: {
    ...IN_INK,
    ground: PALETTE.sky,
    layout: "overlay",
    max_headline: 108,
    box_padding: 0,
    draw: draw_feed,
  },
  age: {
    ...IN_INK,
    ground: PALETTE.mint,
    footer: "paper",
    layout: "top",
    max_headline: 108,
    box_padding: 0,
    draw: draw_age,
  },
  comments: {
    ...IN_INK,
    ground: PALETTE.lilac,
    layout: "bottom",
    max_headline: 92,
    box_padding: 16,
    draw: draw_comments,
  },
  time: {
    ...IN_INK,
    ground: PALETTE.lime,
    layout: "bottom",
    max_headline: 108,
    box_padding: 24,
    draw: draw_time,
  },
  searches: {
    ...IN_INK,
    ground: PALETTE.teal,
    layout: "top",
    max_headline: 108,
    box_padding: 20,
    draw: draw_searches,
  },
  likes: {
    ...IN_INK,
    ground: PALETTE.blush,
    layout: "top",
    max_headline: 116,
    box_padding: 20,
    draw: draw_likes,
  },
  again: {
    ...IN_INK,
    ground: PALETTE.yellow,
    layout: "bottom",
    max_headline: 108,
    box_padding: 20,
    draw: draw_again,
  },
  hours: {
    ...IN_PAPER,
    ground: PALETTE.ink,
    layout: "top",
    max_headline: 104,
    box_padding: 20,
    draw: draw_hours,
  },
  days: {
    ...IN_INK,
    ground: PALETTE.frost,
    layout: "top",
    max_headline: 104,
    box_padding: 24,
    draw: draw_days,
  },
  crowd: {
    ...IN_PAPER,
    ground: PALETTE.ink,
    layout: "top",
    max_headline: 104,
    box_padding: 24,
    draw: draw_crowd,
  },
  day: {
    ...IN_PAPER,
    ground: PALETTE.blue,
    layout: "top",
    max_headline: 104,
    box_padding: 12,
    draw: draw_day,
  },
  chats: {
    ...IN_INK,
    ground: PALETTE.aqua,
    layout: "bottom",
    max_headline: 92,
    box_padding: 20,
    draw: draw_chats,
  },
  title: {
    ...IN_PAPER,
    ground: PALETTE.blue,
    layout: "top",
    max_headline: 116,
    box_padding: 24,
    draw: draw_title,
  },
  character: {
    ...IN_INK,
    ground: PALETTE.pink,
    layout: "bottom",
    max_headline: 92,
    box_padding: 4,
    draw: draw_character,
  },
};
