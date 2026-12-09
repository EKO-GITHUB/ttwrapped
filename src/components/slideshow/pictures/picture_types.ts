import { Story_Stats } from "@/stores/story/story_types";

export type Box = { x: number; y: number; w: number; h: number };

export type Picture_Variant = "slide" | "tile" | "image";

export type Picture_Input = {
  /** The whole canvas, for what runs to the edges. */
  frame: { w: number; h: number };
  /** The part of it that text leaves to the picture. */
  box: Box;
  /** Where text that lies over the picture ends, so nothing is drawn through it. */
  text_bottom?: number;
  /** Size of text and spacing: 1 on a 390 px phone, 2.5 on an image. */
  unit: number;
  stats: Story_Stats;
  /** Text inside the picture: layer names, days per search, times of the day, names of the two piles. */
  labels: string[];
  /** 0 to 1: how far the picture's one movement is. */
  t: number;
  variant: Picture_Variant;
  art?: CanvasImageSource;
  /** Search terms, only once the person asked to see them. */
  terms?: string[];
  /** The slide's question is still open, so the picture mustn't give the answer away. */
  is_question?: boolean;
  /** What the person guessed. Only on the slide, never on a picture to share. */
  guess?: number;
  /** Speech bubbles with words the person asked for need a part of the box: what is left, and how far the picture has moved. */
  room?: { box: Box; moved: number };
  /** Called once the picture is finished, with the part of it that the next slide can open from. */
  mark_spot?: (spot: Box) => void;
};

export type Draw_Picture = (ctx: CanvasRenderingContext2D, input: Picture_Input) => void;
