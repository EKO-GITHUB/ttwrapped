"use client";

import { ExternalLink } from "lucide-react";
import { CSSProperties, Fragment, MouseEvent, ReactNode, RefObject, useLayoutEffect, useRef, useState } from "react";
import { Slide_Picture } from "@/components/slideshow/Slide_Picture";
import { has_spaces, split_at_line_breaks } from "@/components/slideshow/pictures/line_breaks";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { get_headline_rise, get_line_heights } from "@/components/slideshow/pictures/picture_fonts";
import { Slide_Definition } from "@/components/slideshow/slide_registry";
import { Story_Layout, fit_headline, useStory_Layout } from "@/components/slideshow/useStory_Layout";
import { useReduced_Motion } from "@/hooks/useReduced_Motion";
import { t } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import { Slide_Id } from "@/stores/slide_sources";
import { Slide_Copy, Story_Stats } from "@/stores/story/story_types";

type Story_Slide_Props = {
  id: Slide_Id;
  definition: Slide_Definition;
  copy: Slide_Copy;
  stats: Story_Stats;
  frame_ref: RefObject<HTMLDivElement | null>;
  art?: HTMLImageElement;
  terms?: string[];
  is_paused: boolean;
  /** Opened while the story was paused: everything is there at once. */
  starts_still: boolean;
  /** Changes when the headline font arrives, so the size is measured again. */
  font_state: string;
  /** An extra line the person asked for. */
  revealed?: ReactNode;
  action?: ReactNode;
};

const SENTENCE_SIZE = "calc(1.3125 * var(--rem) * var(--unit))";
const NOTE_SIZE = "max(0.875 * var(--rem), 0.96875 * var(--rem) * var(--unit))";
/** Headlines of a phone on its side, which is low. */
const SIDEWAYS_HEADLINE = 0.6;

/**
 * A slide: one canvas over the whole frame and the text on top of it. Kicker, headline and sentences come above or below
 * the empty row the picture is drawn in. All text is there from the start and only fades in, so nothing ever moves.
 */
export function Story_Slide({
  id,
  definition,
  copy,
  stats,
  frame_ref,
  art,
  terms,
  is_paused,
  starts_still,
  font_state,
  revealed,
  action,
}: Story_Slide_Props) {
  const text_ref = useRef<HTMLDivElement>(null);
  const slot_ref = useRef<HTMLDivElement>(null);
  const note_ref = useRef<HTMLParagraphElement>(null);
  const overlay_ref = useRef<HTMLDivElement>(null);
  const prefers_reduced_motion = useReduced_Motion();
  const [is_still_from_start] = useState(starts_still);
  const [was_paused, set_was_paused] = useState(starts_still);
  const { layout, has_room_for_picture } = useStory_Layout(
    frame_ref,
    text_ref,
    slot_ref,
    definition.box_padding,
    note_ref,
    overlay_ref,
  );

  if (is_paused && !was_paused) set_was_paused(true);

  const is_age = id === "age";
  // The one about time says that it is an estimate.
  const has_note_made_way = id !== "time" && layout !== null && !layout.has_room_for_note;
  const is_sideways = layout?.is_sideways ?? false;
  const is_overlay = definition.layout === "overlay" && !is_sideways;
  const is_text_on_picture = has_room_for_picture && !is_sideways;
  const is_action_on_dark = definition.text === "paper" || (is_age && is_text_on_picture);
  const text_color = definition.text === "paper" ? PALETTE.paper : PALETTE.ink;
  const shows_all_text = was_paused || prefers_reduced_motion;

  const headline_block = (
    <div
      ref={definition.layout === "overlay" ? overlay_ref : undefined}
      className={cn(is_overlay && "self-start")}
      style={is_overlay ? { width: "calc(66cqw - 1.5 * var(--rem) * var(--unit))", paddingTop: "0.25rem" } : undefined}
    >
      {copy.kicker && (
        <p className={cn(id === "cover" && "truncate font-extrabold")}>
          <Slide_Words text={copy.kicker} />
        </p>
      )}
      <Headline
        text={copy.headline}
        max_size={definition.max_headline * (is_sideways ? SIDEWAYS_HEADLINE : 1)}
        column_width={layout && get_column_width(layout.frame.w, layout.unit, is_overlay)}
        font_state={font_state}
        className={get_fade(shows_all_text, "delay-[1200ms]")}
      />
      <div className={get_fade(shows_all_text, "delay-[1500ms]")}>
        {copy.sentences.map((sentence, index) => (
          <p
            key={index}
            className="text-pretty"
          >
            <Slide_Words text={sentence} />
          </p>
        ))}
        {revealed}
      </div>
    </div>
  );

  const below_block = copy.below && (
    <div
      className={cn(get_fade(shows_all_text, "delay-[1500ms]"), is_age && is_text_on_picture && "flex items-center")}
      style={
        is_age && is_text_on_picture
          ? {
              height: "calc(6.5 * var(--rem) * var(--unit))",
              fontSize: "calc(1.05 * var(--rem) * var(--unit))",
              paddingInlineStart: "calc(3.5 * var(--rem) * var(--unit))",
              color: PALETTE.paper,
            }
          : undefined
      }
    >
      {copy.below.map((sentence, index) => (
        <p
          key={index}
          className="text-pretty break-words"
        >
          <Slide_Words text={sentence} />
        </p>
      ))}
    </div>
  );

  const slot = (
    <div
      ref={slot_ref}
      className="min-h-0"
    />
  );

  return (
    <>
      {is_sideways && id === "cover" && (
        <div
          className="absolute inset-x-0 top-0 h-[72px]"
          style={{ backgroundColor: PALETTE.ink }}
        />
      )}
      {layout && has_room_for_picture && (
        <Slide_Picture
          draw={definition.draw}
          frame={layout.frame}
          box={layout.box}
          text_bottom={layout.text_bottom}
          unit={layout.unit}
          stats={stats}
          labels={copy.labels ?? NO_LABELS}
          art={art}
          terms={terms}
          is_still={is_still_from_start || prefers_reduced_motion}
          is_paused={is_paused}
        />
      )}
      <Slide_Text_Layer
        ref={text_ref}
        layout={layout}
        has_picture={has_room_for_picture}
        is_half={is_sideways}
        rows={is_sideways ? "auto minmax(0, 1fr) auto" : get_rows(definition.layout)}
        color={text_color}
      >
        {(definition.layout === "top" || is_sideways) && (
          <>
            {headline_block}
            <Spaced_Slot>{slot}</Spaced_Slot>
          </>
        )}
        {definition.layout === "bottom" && !is_sideways && (
          <>
            <Spaced_Slot is_above_text>{slot}</Spaced_Slot>
            {headline_block}
          </>
        )}
        {is_overlay && (
          <div className="grid min-h-0 grid-cols-1 grid-rows-1 pb-3 *:col-start-1 *:row-start-1">
            {slot}
            {headline_block}
          </div>
        )}
        <div className="relative">
          {below_block}
          {copy.note && (
            <p
              ref={note_ref}
              data-made-way={has_note_made_way}
              className={cn(
                "pt-1.5 text-pretty",
                has_note_made_way && "invisible absolute inset-x-0 bottom-0",
                get_fade(shows_all_text, "delay-[1800ms]"),
              )}
              style={{ fontSize: NOTE_SIZE }}
            >
              <Slide_Words text={copy.note} />
            </p>
          )}
          {action && (
            <div
              className={cn("pt-2.5", get_fade(shows_all_text, "delay-[1500ms]"))}
              style={get_action_colors(is_action_on_dark)}
            >
              {action}
            </div>
          )}
        </div>
      </Slide_Text_Layer>
    </>
  );
}

/**
 * Holds a slide's text above its picture and the tap zones. It lets taps through, so buttons and links inside it turn
 * them on again for themselves. Only text that has to scroll catches taps, and passes them on.
 */
export function Slide_Text_Layer({
  ref,
  layout,
  has_picture = true,
  is_half = false,
  rows,
  color,
  children,
}: {
  ref: RefObject<HTMLDivElement | null>;
  layout: Story_Layout | null;
  has_picture?: boolean;
  is_half?: boolean;
  rows: string;
  color: string;
  children: ReactNode;
}) {
  const style: CSSProperties & { "--unit": number } = {
    "--unit": layout?.unit ?? 1,
    gridTemplateRows: rows,
    paddingBottom: layout?.is_sideways ? "1rem" : "max(1.75rem, env(safe-area-inset-bottom))",
    paddingInline: "calc(1.5 * var(--rem) * var(--unit))",
    fontSize: SENTENCE_SIZE,
    lineHeight: get_line_heights().text,
    color,
    visibility: layout ? "visible" : "hidden",
  };

  const has_to_scroll = layout?.has_to_scroll ?? false;

  return (
    <div
      ref={ref}
      data-has-picture={has_picture}
      data-scrolls={has_to_scroll}
      tabIndex={has_to_scroll ? 0 : undefined}
      onClick={has_to_scroll ? pass_tap_on : undefined}
      className={cn(
        "group/slide absolute start-0 top-[calc(var(--rem)*4.75)] bottom-0 z-10 grid grid-cols-1 font-medium",
        is_half ? "end-1/2" : "end-0",
        has_to_scroll
          ? "overflow-y-auto outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid"
          : "pointer-events-none",
      )}
      style={style}
    >
      {children}
    </div>
  );
}

/** Chinese, Japanese and Thai break between the same words as on the picture to share. */
export function Slide_Words({ text }: { text: string }) {
  if (has_spaces()) return text;

  return (
    <span className="wrap-anywhere break-keep">
      {split_at_line_breaks(text).map((words, index) => (
        <Fragment key={index}>
          {words}
          <wbr />
        </Fragment>
      ))}
    </span>
  );
}

/** To the tap zone below the text. */
function pass_tap_on({ target, clientX, clientY }: MouseEvent<HTMLElement>) {
  if (target instanceof Element && target.closest("button, a")) return;
  const below = document.elementsFromPoint(clientX, clientY);
  below.find((element): element is HTMLButtonElement => element instanceof HTMLButtonElement)?.click();
}

const NO_LABELS: string[] = [];

const ACTION_CLASS =
  "pointer-events-auto inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-start font-semibold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-current";

type Slide_Action_Props = {
  children: ReactNode;
  color: string;
  text_color: string;
  on_use: () => void;
};

export function Slide_Button({ children, color, text_color, on_use }: Slide_Action_Props) {
  return (
    <span style={{ color }}>
      <button
        type="button"
        onClick={on_use}
        className={ACTION_CLASS}
        style={get_action_style(color)}
      >
        <span style={{ color: text_color }}>{children}</span>
      </button>
    </span>
  );
}

/** Mostly opens one of the person's own videos. TikTok learns that it was opened, like with any link. */
export function Slide_Link({ children, color, text_color, on_use, href }: Slide_Action_Props & { href: string }) {
  return (
    <span style={{ color }}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={on_use}
        className={ACTION_CLASS}
        style={get_action_style(color)}
      >
        <span style={{ color: text_color }}>{children}</span>
        <ExternalLink
          aria-hidden="true"
          className="size-4 shrink-0"
          style={{ color: text_color }}
        />
        <span className="sr-only">{t("page.opens_in_new_tab")}</span>
      </a>
    </span>
  );
}

/** For the buttons and links in a slide's action, which don't know whether a dark part of the picture is behind them. */
function get_action_colors(is_on_dark: boolean): CSSProperties & Record<`--${string}`, string> {
  return {
    "--action": is_on_dark ? PALETTE.paper : PALETTE.ink,
    "--action-text": is_on_dark ? PALETTE.ink : PALETTE.paper,
  };
}

function get_action_style(color: string): CSSProperties {
  return { backgroundColor: color, fontSize: NOTE_SIZE };
}

/** Headlines stay on one line: as large as the slide allows, or as the column is wide. */
function Headline({
  text,
  max_size,
  column_width,
  font_state,
  className,
}: {
  text: string;
  max_size: number;
  column_width: number | null;
  font_state: string;
  className?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [fitted, set_fitted] = useState(0);

  useLayoutEffect(() => {
    const headline = ref.current;
    if (!headline || column_width === null) return;
    const fit = () => set_fitted(fit_headline(headline, column_width));
    fit();
    // A browser that translates the page changes the words without React.
    const observer = new ResizeObserver(fit);
    observer.observe(headline);
    return () => observer.disconnect();
  }, [text, column_width, font_state]);

  return (
    <h2
      ref={ref}
      key={font_state}
      className={cn("w-max pb-[0.06em] font-black whitespace-nowrap font-stretch-condensed", className)}
      style={{
        fontSize: `min(${fitted}px, ${max_size / 16} * var(--rem) * var(--unit))`,
        lineHeight: get_line_heights().headline,
        paddingTop: `${get_headline_rise(text)}em`,
      }}
    >
      {text}
    </h2>
  );
}

export function Spaced_Slot({ is_above_text = false, children }: { is_above_text?: boolean; children: ReactNode }) {
  return (
    <div
      className="grid min-h-0 grid-rows-[minmax(0,1fr)]"
      style={
        is_above_text
          ? { paddingBottom: "calc(1.0625 * var(--rem) * var(--unit))" }
          : { paddingBlock: "calc(0.75 * var(--rem) * var(--unit))" }
      }
    >
      {children}
    </div>
  );
}

function get_rows(layout: Slide_Definition["layout"]) {
  if (layout === "top") return "auto minmax(0, 1fr) auto";
  return layout === "bottom" ? "minmax(0, 1fr) auto auto" : "minmax(min-content, 1fr) auto";
}

function get_column_width(frame_width: number, unit: number, is_overlay: boolean) {
  const padding = 24 * unit;
  return is_overlay ? frame_width * 0.66 - padding : frame_width - padding * 2;
}

function get_fade(shows_all_text: boolean, delay: string) {
  return shows_all_text ? undefined : cn("animate-in fill-mode-both fade-in transition-none duration-200", delay);
}
