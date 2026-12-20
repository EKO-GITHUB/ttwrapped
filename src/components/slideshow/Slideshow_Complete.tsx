"use client";

import { BarChart3, Download, RotateCcw, Share, SlidersHorizontal, Upload, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Feedback } from "@/components/custom/Feedback";
import Schema_Drift_Notice from "@/components/custom/Schema_Drift_Notice";
import { Character_Dialog } from "@/components/slideshow/Character_Dialog";
import { Friend_Section } from "@/components/slideshow/Friend_Section";
import { Image_Dialog, SHARE_MESSAGES } from "@/components/slideshow/Image_Dialog";
import { Picture_Grid } from "@/components/slideshow/Picture_Grid";
import { Share_Habits } from "@/components/slideshow/Share_Habits";
import { Story_Button } from "@/components/slideshow/Story_Button";
import { Story_Method } from "@/components/slideshow/Story_Method";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { can_share_images, save_image, share_image } from "@/components/slideshow/share_image";
import {
  Image_Context,
  Image_Target,
  describe_story_image,
  get_card_kinds,
  get_image_name,
} from "@/components/slideshow/story_images";
import { useCharacter_Art } from "@/components/slideshow/useCharacter_Art";
import { useImage_Context, useStory_Image } from "@/components/slideshow/useStory_Image";
import { t } from "@/i18n/texts";
import { show_instructions } from "@/lib/show_instructions";
import { cn } from "@/lib/utils";
import { Card_Kind, get_card_name } from "@/stores/story/card_facts";
import { Story_Stats } from "@/stores/story/story_types";
import { useData_store } from "@/stores/useData_store";

/** After the story: a card to share, the dashboard, and every slide as a picture. */
export default function Slideshow_Complete() {
  const stats = useData_store((state) => state.story_stats);
  return stats && <Finish_View stats={stats} />;
}

function Finish_View({ stats }: { stats: Story_Stats }) {
  const [target, set_target] = useState<Image_Target | null>(null);
  const [is_choosing, set_is_choosing] = useState(false);
  const heading_ref = useRef<HTMLHeadingElement>(null);

  const go_to_slideshow = useData_store((state) => state.go_to_slideshow);
  const go_to_dashboard = useData_store((state) => state.go_to_dashboard);
  const reset = useData_store((state) => state.reset);
  const was_story_closed = useData_store((state) => state.was_story_closed);

  const context = useImage_Context(stats);
  const { characters, character, is_demo_mode, slide_ids } = context;
  const art = useCharacter_Art(character);
  const card_kinds = get_card_kinds(context);

  useEffect(() => heading_ref.current?.focus({ preventScroll: true }), []);

  const handle_get_file = () => {
    reset();
    // Once the home page is there.
    requestAnimationFrame(show_instructions);
  };

  return (
    <div
      className="-mb-16 grow px-4 py-8 text-black sm:py-12"
      style={{ backgroundColor: PALETTE.sky }}
    >
      <div className="mx-auto grid max-w-[60rem] grid-cols-1 gap-10">
        <section
          aria-labelledby="cards-heading"
          className="grid grid-cols-1 justify-items-center gap-5"
        >
          <div className="grid gap-1 text-center">
            <h1
              ref={heading_ref}
              id="cards-heading"
              tabIndex={-1}
              className="text-5xl leading-none font-black text-balance font-stretch-condensed outline-none sm:text-6xl"
            >
              {get_heading(is_demo_mode, was_story_closed, card_kinds.length)}
            </h1>
            {!is_demo_mode && <p className="font-medium">{t("cards.finish_text")}</p>}
          </div>

          {is_demo_mode && (
            <Story_Button
              variant="ink"
              onClick={handle_get_file}
            >
              {t("cards.get_file")}
            </Story_Button>
          )}

          <ul
            className={cn(
              "grid w-full gap-4 sm:gap-8",
              card_kinds.length > 1 ? "max-w-xl grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))]" : "max-w-64",
            )}
          >
            {card_kinds.map((kind) => (
              <li
                key={kind}
                className="row-span-2 grid grid-cols-1 grid-rows-subgrid gap-3 text-center"
              >
                <Share_Card
                  kind={kind}
                  has_name={card_kinds.length > 1}
                  context={context}
                  on_open={() => set_target({ type: "card", kind })}
                />
              </li>
            ))}
          </ul>

          <div className="flex w-full max-w-xl flex-col gap-3 sm:flex-row sm:justify-center">
            {is_demo_mode && (
              <Story_Button onClick={reset}>
                <Upload aria-hidden="true" />
                {t("cards.use_own_file")}
              </Story_Button>
            )}
            <Story_Button
              variant="ink"
              onClick={go_to_dashboard}
            >
              <BarChart3 aria-hidden="true" />
              {t("cards.open_dashboard")}
            </Story_Button>
            {characters.length > 1 && (
              <Story_Button onClick={() => set_is_choosing(true)}>
                <Users aria-hidden="true" />
                {t("cards.choose_animal")}
              </Story_Button>
            )}
          </div>
          <Feedback after_story />
        </section>

        <Friend_Section context={context} />

        <Share_Habits />

        <Schema_Drift_Notice asks_about_new_content />

        <Picture_Grid
          context={context}
          art={art}
          on_open={set_target}
        />

        <div className="flex flex-wrap gap-3">
          <Story_Button onClick={go_to_slideshow}>
            <RotateCcw aria-hidden="true" />
            {t("cards.watch_again")}
          </Story_Button>
          {!is_demo_mode && (
            <Story_Button onClick={reset}>
              <Upload aria-hidden="true" />
              {t("cards.use_another_file")}
            </Story_Button>
          )}
        </div>

        <Story_Method
          stats={stats}
          slide_ids={slide_ids}
        />
      </div>

      <Image_Dialog
        target={target}
        stats={stats}
        on_close={() => set_target(null)}
      />
      <Character_Dialog
        is_open={is_choosing}
        characters={characters}
        character={character}
        stats={stats}
        on_close={() => set_is_choosing(false)}
      />
    </div>
  );
}

/**
 * One tap on a button sends or saves the card. A tap on the card itself opens everything else that can be done with it.
 * The two parts are rows of the list, so the buttons of both cards are level when only one name needs two lines.
 */
function Share_Card({
  kind,
  has_name,
  context,
  on_open,
}: {
  kind: Card_Kind;
  has_name: boolean;
  context: Image_Context;
  on_open: () => void;
}) {
  const [message, set_message] = useState("");
  const [target] = useState<Image_Target>({ type: "card", kind });
  const { image, is_current, did_fail, retry } = useStory_Image(target, context);
  const can_share = can_share_images();

  const label_values = { kind: has_name ? kind : "only" };

  const handle_send = async (send: typeof share_image | typeof save_image) => {
    if (!image || !is_current) return;
    const result = await send(image.blob, get_image_name(target));
    set_message(result === "failed" ? t("cards.card_share_failed") : SHARE_MESSAGES[result]);
  };

  return (
    <>
      <button
        type="button"
        onClick={on_open}
        className="group grid cursor-pointer content-start gap-2 rounded-2xl outline-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-black focus-visible:outline-solid"
      >
        <span
          className="block aspect-[9/16] overflow-hidden rounded-2xl border-3 border-black transition-transform group-hover:-rotate-1 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
          style={{ backgroundColor: PALETTE.pink }}
        >
          {image && (
            <img
              src={image.url}
              alt={describe_story_image(target, context)}
              className="size-full"
            />
          )}
        </span>
        <span className="font-bold">
          {has_name ? get_card_name(kind) : t("cards.card_change")}
          <span className="whitespace-nowrap">
            {" "}
            <SlidersHorizontal
              aria-hidden="true"
              className="inline size-4 align-[-0.125em]"
            />
          </span>
        </span>
      </button>
      <div className="grid grid-cols-1 content-start gap-2 *:px-3">
        {did_fail ? (
          <Story_Button
            variant="ink"
            onClick={retry}
          >
            <RotateCcw aria-hidden="true" />
            {t("cards.try_again")}
          </Story_Button>
        ) : (
          <>
            {can_share && (
              <Story_Button
                variant="ink"
                aria-disabled={!is_current}
                aria-label={t("cards.share_card_label", label_values)}
                onClick={() => void handle_send(share_image)}
              >
                <Share aria-hidden="true" />
                {t("cards.share")}
              </Story_Button>
            )}
            <Story_Button
              variant={can_share ? "paper" : "ink"}
              aria-disabled={!is_current}
              aria-label={t("cards.save_card_label", label_values)}
              onClick={() => void handle_send(save_image)}
            >
              <Download aria-hidden="true" />
              {t("cards.save")}
            </Story_Button>
          </>
        )}
        <p
          role="status"
          className="text-sm font-medium empty:hidden"
        >
          {did_fail ? t("cards.card_not_drawn") : message}
        </p>
      </div>
    </>
  );
}

function get_heading(is_demo_mode: boolean, was_story_closed: boolean, card_count: number) {
  if (is_demo_mode) return t("cards.finish_heading_demo");
  if (was_story_closed) return t("cards.finish_heading_closed");
  return card_count > 1 ? t("cards.finish_heading_pick") : t("cards.finish_heading_one_card");
}
