import { tiktok_sans } from "@/lib/fonts";

const TEXT_WEIGHTS = [500, 600, 800];

export function get_text_font(size: number, weight: number) {
  return `${weight} ${size}px ${tiktok_sans.style.fontFamily}`;
}

export function get_headline_font(size: number) {
  return `900 condensed ${size}px ${tiktok_sans.style.fontFamily}`;
}

/** A canvas doesn't wait for fonts or draw again when they arrive. */
export async function load_story_fonts() {
  await Promise.all(
    [get_headline_font(100), ...TEXT_WEIGHTS.map((weight) => get_text_font(40, weight))].map((font) =>
      document.fonts.load(font),
    ),
  );
}
