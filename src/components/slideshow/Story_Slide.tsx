"use client";

import { ExternalLink } from "lucide-react";
import { CSSProperties, Fragment, MouseEvent, ReactNode, RefObject, useLayoutEffect, useRef, useState } from "react";
import { Slide_Picture } from "@/components/slideshow/Slide_Picture";
import { Private_Words, Speech_Bubbles, useBubble_Fit } from "@/components/slideshow/Speech_Bubbles";
import { has_spaces, split_at_line_breaks } from "@/components/slideshow/pictures/line_breaks";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { get_headline_rise, get_line_heights } from "@/components/slideshow/pictures/picture_fonts";
import { Slide_Definition } from "@/components/slideshow/slide_registry";
import { Story_Layout, fit_headline, useStory_Layout } from "@/components/slideshow/useStory_Layout";
import { useReduced_Motion } from "@/hooks/useReduced_Motion";
import { t } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import { Slide_Id } from "@/stores/slide_sources";
import { Private_Sentence, Slide_Copy, Story_Stats } from "@/stores/story/story_types";

type Story_Slide_Props = {
  id: Slide_Id;
  definition: Slide_Definition;
  copy: Slide_Copy;
  stats: Story_Stats;
  art?: HTMLImageElement;
  terms?: string[];
  guess?: number;
  /** On screen before its turn: nothing moves or fades in yet. */
  is_ahead: boolean;
  is_paused: boolean;
  /** Everything is there at once. */
  starts_still: boolean;
  /** Changes when the headline font arrives, so the size is measured again. */
  font_state: string;
  /** What the person asked to see, in speech bubbles over the picture or, where they don't fit, below the sentences. */
  private_sentences?: Private_Sentence[];
  /** Takes the place of the note once the person asked for it. */
  private_note?: string;
  /** Only read aloud when there is a picture, which shows the same. */
  revealed?: ReactNode;
  is_revealed: boolean;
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
  art,
  terms,
  guess,
  is_ahead,
  is_paused,
  starts_still,
  font_state,
  private_sentences,
  private_note,
  revealed,
  is_revealed,
  action,
}: Story_Slide_Props) {
  const text_ref = useRef<HTMLDivElement>(null);
  const slot_ref = useRef<HTMLDivElement>(null);
  const note_ref = useRef<HTMLParagraphElement>(null);
  const overlay_ref = useRef<HTMLDivElement>(null);
  const bubbles_ref = useRef<HTMLDivElement>(null);
  const prefers_reduced_motion = useReduced_Motion();
  const [is_still_from_start] = useState(starts_still);
  const [was_paused, set_was_paused] = useState(starts_still);
  const [was_revealed] = useState(is_revealed);
  const { layout, has_room_for_picture } = useStory_Layout(
    text_ref,
    slot_ref,
    definition.box_padding,
    note_ref,
    overlay_ref,
  );

  const are_bubbles_at_top = id === "chats";
  const can_have_bubbles = has_room_for_picture && private_sentences !== undefined;
  const bubbles = useBubble_Fit(bubbles_ref, layout, can_have_bubbles, are_bubbles_at_top);
  const has_bubbles = can_have_bubbles && bubbles.size !== "none";
  const note_height = useNote_Height(note_ref, copy.note, private_note, font_state);

  if (is_paused && !was_paused) set_was_paused(true);

  const is_age = id === "age";
  const shows_private_note = is_revealed && Boolean(private_note);
  // The note about time says that it is an estimate.
  const can_note_make_way = id !== "time" && (has_room_for_picture || !shows_private_note);
  const has_note_made_way = can_note_make_way && layout !== null && !layout.has_room_for_note;
  const is_sideways = layout?.is_sideways ?? false;
  const is_overlay = definition.layout === "overlay" && !is_sideways;
  const is_text_on_picture = has_room_for_picture && !is_sideways;
  const is_action_on_dark = definition.text === "paper" || (is_age && is_text_on_picture);
  const text_color = definition.text === "paper" ? PALETTE.paper : PALETTE.ink;
  const shows_all_text = was_paused || prefers_reduced_motion;
  const get_fade = (delay: string) =>
    shows_all_text
      ? undefined
      : cn("animate-in fill-mode-both fade-in transition-none duration-200", delay, is_ahead && "paused");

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
        className={get_fade("delay-[1200ms]")}
      />
      <div className={get_fade("delay-[1500ms]")}>
        {copy.sentences.map((sentence, index) => (
          <p
            key={index}
            className="text-pretty"
          >
            <Slide_Words text={sentence} />
          </p>
        ))}
        {revealed}
        {private_sentences && !has_bubbles && (
          <div role="status">
            {private_sentences.map((sentence, index) => (
              <p
                key={index}
                className="text-pretty wrap-anywhere"
              >
                <Private_Words sentence={sentence} />
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const below_block = copy.below && (
    <div
      className={cn(get_fade("delay-[1500ms]"), is_age && is_text_on_picture && "flex items-center")}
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
          guess={guess}
          room={bubbles.room}
          is_room_still={was_revealed || prefers_reduced_motion}
          is_still={is_still_from_start || prefers_reduced_motion}
          is_paused={is_paused || is_ahead}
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
                "pt-1.5 text-pretty break-words",
                has_note_made_way && "invisible absolute inset-x-0 bottom-0",
                is_revealed && private_note === "" && "invisible",
                get_fade("delay-[1800ms]"),
              )}
              style={{ fontSize: NOTE_SIZE, minHeight: note_height }}
            >
              {shows_private_note ? private_note : <Slide_Words text={copy.note} />}
            </p>
          )}
          {action && (
            <div
              className={cn("pt-2.5", get_fade("delay-[1500ms]"))}
              style={get_action_colors(is_action_on_dark)}
            >
              {action}
            </div>
          )}
        </div>
      </Slide_Text_Layer>
      {layout && has_bubbles && (
        <Speech_Bubbles
          ref={bubbles_ref}
          sentences={private_sentences}
          layout={layout}
          size={bubbles.size === "small" ? "small" : "large"}
          is_at_top={are_bubbles_at_top}
          is_still={was_revealed || prefers_reduced_motion}
        />
      )}
    </>
  );
}

/** Room for the longer one of a note and the text that takes its place later, so that nothing moves then. */
function useNote_Height(
  note_ref: RefObject<HTMLElement | null>,
  note_text: string | undefined,
  private_note: string | undefined,
  font_state: string,
) {
  const [height, set_height] = useState<number>();

  useLayoutEffect(() => {
    const note = note_ref.current;
    if (!note?.parentElement || !note_text || !private_note) return;
    const measure = () => set_height(Math.max(measure_note(note, note_text), measure_note(note, private_note)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(note.parentElement);
    return () => observer.disconnect();
  }, [note_ref, note_text, private_note, font_state]);

  return height;
}

/** With the text in a copy of the note, which is out of the page again before anybody can see or hear it. */
function measure_note(note: HTMLElement, text: string) {
  const copy = document.createElement("p");
  copy.className = note.className;
  copy.classList.add("invisible", "absolute", "inset-x-0");
  copy.style.fontSize = note.style.fontSize;
  copy.textContent = text;
  note.after(copy);
  const { height } = copy.getBoundingClientRect();
  copy.remove();
  return Math.ceil(height);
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
          ? "pointer-events-auto overflow-y-auto outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid"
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

/** As large as the button, so that nothing moves when the button is gone or has a shorter text. */
export function Button_Place({ children }: { children: ReactNode }) {
  return (
    <span>
      <span
        className={ACTION_CLASS}
        style={{ fontSize: NOTE_SIZE }}
      >
        {children}
      </span>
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
