import { load_character_art, render_card_image, render_slide_image } from "@/components/slideshow/render_image";
import { t } from "@/i18n/texts";
import { Slide_Id } from "@/stores/slide_sources";
import {
  Card_Fact_Id,
  Card_Kind,
  get_card_description,
  get_card_fact,
  get_default_card_facts,
  get_image_footer,
} from "@/stores/story/card_facts";
import { Character_Id, get_character_copy, is_fact_a_total } from "@/stores/story/characters";
import { get_scroll_title } from "@/stores/story/scroll_title";
import { get_slide_copy } from "@/stores/story/slide_copy";
import { Story_Stats } from "@/stores/story/story_types";

export type Image_Target = { type: "slide"; id: Slide_Id } | { type: "card"; kind: Card_Kind };

export type Image_Context = {
  stats: Story_Stats;
  slide_ids: Slide_Id[];
  characters: Character_Id[];
  character: Character_Id;
  card_facts: Record<Card_Kind, Card_Fact_Id[] | null>;
  /** The person's own username is on their cards. */
  shows_name: boolean;
  is_demo_mode: boolean;
};

/**
 * Draws the picture exactly as it will be shared: in the "I" voice, without a friend's name or a search, and without the
 * person's own name unless they put it on.
 */
export async function render_story_image(target: Image_Target, context: Image_Context): Promise<Blob> {
  const { stats, character } = context;
  const load_art = () => load_character_art(character);

  if (target.type === "slide") {
    const art = target.id === "character" ? await load_art() : undefined;
    const footer = get_image_footer(stats, context.is_demo_mode);
    return render_slide_image({ id: target.id, copy: get_image_copy(target.id, context), stats, art, footer });
  }
  return render_card_image({
    stats,
    scroll_title: get_scroll_title(stats),
    character: get_character_copy(character, stats, "me"),
    show_fact: does_card_show_fact(target.kind, context),
    facts: get_shown_facts(target.kind, context),
    art: await load_art(),
    footer: get_card_footer(context),
  });
}

/** For apps that let people describe a picture. */
export function describe_story_image(target: Image_Target, context: Image_Context) {
  const { stats, character } = context;
  if (target.type === "slide") {
    return t("cards.image_description", {
      text: get_image_copy(target.id, context).read_aloud,
      footer: get_image_footer(stats, context.is_demo_mode),
    });
  }
  return get_card_description(
    get_scroll_title(stats),
    get_character_copy(character, stats, "me"),
    get_shown_facts(target.kind, context),
    does_card_show_fact(target.kind, context),
    get_card_footer(context),
  );
}

export function get_image_name(target: Image_Target) {
  if (target.type === "slide") return `tiktok-${target.id}.png`;
  return target.kind === "with_totals" ? "tiktok-card-with-totals.png" : "tiktok-card.png";
}

export function get_card_fact_choice(kind: Card_Kind, { card_facts, stats, slide_ids }: Image_Context) {
  return card_facts[kind] ?? get_default_card_facts(kind, stats, slide_ids);
}

/** Both cards, or one when they would look the same. */
export function get_card_kinds(context: Image_Context): Card_Kind[] {
  const { stats, slide_ids } = context;
  const has_both = get_default_card_facts("without_totals", stats, slide_ids).length > 0;
  return has_both ? ["with_totals", "without_totals"] : ["with_totals"];
}

function does_card_show_fact(kind: Card_Kind, context: Image_Context) {
  if (kind !== "with_totals") return false;
  return !is_fact_a_total(context.character) || get_card_fact_choice(kind, context).includes("videos");
}

function get_card_footer({ stats, is_demo_mode, shows_name }: Image_Context) {
  return get_image_footer(stats, is_demo_mode, shows_name ? stats.username : null);
}

function get_image_copy(id: Slide_Id, { stats, characters, character }: Image_Context) {
  return get_slide_copy(id, stats, { voice: "me", guess: null, characters, character });
}

function get_shown_facts(kind: Card_Kind, context: Image_Context) {
  return get_card_fact_choice(kind, context).flatMap((id) => get_card_fact(id, context.stats, context.slide_ids) ?? []);
}
