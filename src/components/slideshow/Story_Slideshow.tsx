"use client";

import { ChevronLeft, ChevronRight, Pause, Play, Share, X } from "lucide-react";
import {
  CSSProperties,
  type MouseEvent,
  ReactNode,
  Ref,
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
} from "react";
import { Character_Dialog } from "@/components/slideshow/Character_Dialog";
import { Image_Dialog } from "@/components/slideshow/Image_Dialog";
import { MAX_FRAME_TIME } from "@/components/slideshow/Slide_Picture";
import { Story_Panel } from "@/components/slideshow/Story_Panel";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { SLIDE_REGISTRY } from "@/components/slideshow/slide_registry";
import { Direction } from "@/components/slideshow/swipe";
import { useCharacter_Art } from "@/components/slideshow/useCharacter_Art";
import { useSlide_Motion } from "@/components/slideshow/useSlide_Motion";
import { useCharacter, useOpen_Slide } from "@/components/slideshow/useStory";
import { useHeadline_Font } from "@/components/slideshow/useStory_Layout";
import { is_rtl, t } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import { get_areas_with_loss, get_empty_areas } from "@/stores/schema_drift";
import { STAT_SLIDE_SUBSECTIONS, Slide_Id } from "@/stores/slide_sources";
import { count_words } from "@/stores/story/slide_copy";
import { join_sentences } from "@/stores/story/story_text";
import { Guess, Slide_Copy, Story_Stats } from "@/stores/story/story_types";
import { useData_store } from "@/stores/useData_store";
import { Slideshow_Validation_Error } from "./Slideshow_Validation_Error";

/** `preload_app` needs it too, and a file of its own would be one more request for every visitor. */
export { load_story_fonts } from "@/components/slideshow/pictures/picture_fonts";

/** "held" is a pause by using something on a slide; it ends with the next slide. "paused" is the person's choice. */
type Pause_State = "running" | "held" | "paused";
type Open_Dialog = "image" | "character" | null;

const PICTURE_TIME = 1500;
const MIN_READING_TIME = 4500;
const WORDS_PER_SECOND = 3.5;
const TAKE_IN_TIME = 1000;
/** On top, to decide whether to show what is covered. */
const CHOICE_TIME = 8000;
/** A press this long stops the story instead of moving it. */
const LONG_PRESS = 250;

/** Two rings, so the focus is visible on every ground. */
const focus_ring =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-white focus-visible:shadow-[0_0_0_7px_#000]";
const zone_focus_ring =
  "outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid focus-visible:outline-white focus-visible:shadow-[inset_0_0_0_7px_#000]";

/**
 * Text of the story grows with the browser's text size, but only by a third: a slide is one screen. `--spacing` is the
 * unit of Tailwind's sizes, so the buttons follow.
 */
const TEXT_SIZES = { "--rem": "min(1rem, 21px)", "--spacing": "calc(var(--rem) * 0.25)" };

/** Phones show the story full-bleed; larger screens frame it at 9:16, the shape of the images. */
const story_frame_class =
  "@container relative isolate h-full w-full overflow-hidden story-frame:h-[min(100dvh_-_2rem,848px)] story-frame:w-[calc(min(100dvh_-_2rem,848px)*9/16)] story-frame:rounded-2xl";

export default function Story_Slideshow() {
  const stats = useData_store((state) => state.story_stats);
  const slide_ids = useData_store((state) => state.slide_ids);
  const schema_issues = useData_store((state) => state.schema_issues);

  if (!stats || slide_ids.length === 0) {
    return (
      <Slideshow_Validation_Error
        stats={stats}
        affected_areas={get_areas_with_loss(schema_issues, "all")}
        empty_areas={get_empty_areas(schema_issues, STAT_SLIDE_SUBSECTIONS)}
      />
    );
  }

  return (
    <Story
      stats={stats}
      slide_ids={slide_ids}
    />
  );
}

function Story({ stats, slide_ids }: { stats: Story_Stats; slide_ids: Slide_Id[] }) {
  const [current_index, set_current_index] = useState(0);
  const [came_back, set_came_back] = useState(false);
  const [pause_state, set_pause_state] = useState<Pause_State>("running");
  const [is_pressed, set_is_pressed] = useState(false);
  const [is_tab_hidden, set_is_tab_hidden] = useState(false);
  const [open_dialog, set_open_dialog] = useState<Open_Dialog>(null);

  const container_ref = useRef<HTMLDivElement>(null);
  const frame_ref = useRef<HTMLDivElement>(null);
  const progress_ref = useRef<HTMLDivElement>(null);
  const elapsed_ref = useRef(0);
  const text_id = useId();

  const guesses = useData_store((state) => state.guesses);
  const set_guess = useData_store((state) => state.set_guess);
  const uncovered_slides = useData_store((state) => state.uncovered_slides);
  const keeps_covered = useData_store((state) => state.keeps_covered);
  const set_uncovered = useData_store((state) => state.set_uncovered);
  const finish_story = useData_store((state) => state.finish_story);
  const close_story = useData_store((state) => state.close_story);

  const id = slide_ids[current_index] ?? "cover";
  const { copy, question, private_texts, is_revealed, is_choice } = useOpen_Slide(id, stats);
  const { characters, character } = useCharacter(stats);
  const art = useCharacter_Art(character);
  const font_state = useHeadline_Font();
  const is_question = question !== null;
  const is_last = current_index === slide_ids.length - 1;
  const is_waiting = is_question || is_last;
  const is_paused = pause_state !== "running";
  // The bars' names are as much to read as the title itself. Other pictures can be understood without theirs.
  const more_texts = id === "title" ? copy.labels : is_revealed ? private_texts : [];
  const duration = get_duration(copy, more_texts) + (is_choice ? CHOICE_TIME : 0);

  const end_hold = () => set_pause_state((previous) => (previous === "held" ? "running" : previous));

  const handle_answer = (guess: Guess) => {
    elapsed_ref.current = 0;
    set_guess(id, guess);
    end_hold();
  };

  const go = (direction: Direction) => {
    if (direction === 1 && is_question) {
      handle_answer("shown");
      return;
    }
    if (direction === 1 && is_last) {
      finish_story();
      return;
    }
    elapsed_ref.current = 0;
    end_hold();
    if (direction === -1 && current_index === 0) return;
    // The red day in the calendar becomes the slide about it.
    leave_slide(direction, direction === 1 && slide_ids[current_index + 1] === "day");
    set_came_back(direction === -1);
    set_current_index(current_index + direction);
  };

  const get_index = (direction: Direction) => {
    const index = current_index + direction;
    return index < 0 || index >= slide_ids.length || (direction === 1 && is_question) ? null : index;
  };

  const { neighbor, is_touched, leave_slide } = useSlide_Motion({
    container_ref,
    frame_ref,
    current_index,
    get_index,
    is_off: open_dialog !== null,
    on_go: go,
  });
  const is_stopped =
    is_paused ||
    is_pressed ||
    is_touched ||
    is_tab_hidden ||
    is_waiting ||
    open_dialog !== null ||
    font_state === "waiting";
  const neighbor_id = neighbor && slide_ids[neighbor.index];
  // In the order of the story, so a slide stays the same element when it becomes the current one.
  const panels = [
    { index: current_index, place: "current" as const, is_ahead: false },
    ...(neighbor ? [{ index: neighbor.index, place: neighbor.side, is_ahead: neighbor.is_ahead }] : []),
  ].sort((a, b) => a.index - b.index);

  const go_next = () => go(1);
  const go_prev = () => go(-1);

  const toggle_pause = () => {
    if (!is_waiting) set_pause_state((previous) => (previous === "running" ? "paused" : "running"));
  };

  const hold = useCallback(() => {
    set_pause_state((previous) => (previous === "running" ? "held" : previous));
  }, []);

  const handle_private_choice = (is_uncovered: boolean) => {
    if (is_choice) {
      elapsed_ref.current = 0;
      end_hold();
    } else {
      hold();
    }
    set_uncovered(id, is_uncovered);
  };

  const handle_key_down = useEffectEvent((event: KeyboardEvent) => {
    if (open_dialog !== null || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const is_on_control = event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement;

    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      if ((event.key === "ArrowRight") !== is_rtl()) go_next();
      else go_prev();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      scroll_text(container_ref.current, event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === " " && !is_on_control) {
      event.preventDefault();
      toggle_pause();
    } else if (event.key === "Escape") {
      close_story();
    } else if (event.key === "Tab" && container_ref.current) {
      keep_focus_inside(container_ref.current, event);
    }
  });

  const handle_time_up = useEffectEvent(go_next);

  useEffect(() => {
    container_ref.current?.focus();
    const on_key_down = (event: KeyboardEvent) => handle_key_down(event);
    const on_visibility_change = () => set_is_tab_hidden(document.hidden);

    window.addEventListener("keydown", on_key_down);
    document.addEventListener("visibilitychange", on_visibility_change);
    return () => {
      window.removeEventListener("keydown", on_key_down);
      document.removeEventListener("visibilitychange", on_visibility_change);
    };
  }, []);

  useEffect(() => {
    // What had the focus is gone, or on a slide that is leaving.
    const { activeElement } = document;
    if (activeElement === document.body || activeElement?.closest("[inert]")) container_ref.current?.focus();
  }, [current_index, guesses, uncovered_slides, keeps_covered]);

  useEffect(() => {
    const show_progress = () => {
      if (progress_ref.current) {
        const progress = is_last ? 1 : Math.min(1, elapsed_ref.current / duration);
        progress_ref.current.style.transform = `scaleX(${progress})`;
      }
    };
    show_progress();
    if (is_stopped) return;

    let last_timestamp: number | null = null;
    let animation_frame = requestAnimationFrame(function animate(timestamp) {
      elapsed_ref.current += last_timestamp === null ? 0 : Math.min(timestamp - last_timestamp, MAX_FRAME_TIME);
      last_timestamp = timestamp;
      show_progress();
      if (elapsed_ref.current >= duration) handle_time_up();
      else animation_frame = requestAnimationFrame(animate);
    });
    return () => cancelAnimationFrame(animation_frame);
  }, [current_index, is_last, is_stopped, duration]);

  const announcement = join_sentences([
    t("player.slide_position", { number: current_index + 1, total: slide_ids.length }),
    question ? t("player.question", { kicker: question.kicker, question: question.question }) : copy.read_aloud,
    current_index === 0 && t("player.keys"),
  ]);

  return (
    <div className="h-[100dvh]">
      <div
        ref={container_ref}
        data-story
        role="dialog"
        aria-modal="true"
        aria-label={t("player.title")}
        aria-describedby={text_id}
        tabIndex={-1}
        className="fixed inset-0 z-[60] flex items-center justify-center gap-4 outline-none"
        style={{ backgroundColor: PALETTE.ink }}
      >
        <Side_Arrow
          leads_to="previous"
          is_hidden={current_index === 0}
          on_click={go_prev}
        />
        <div
          ref={frame_ref}
          className={cn(story_frame_class, "story-frame:ring-2 story-frame:ring-white/20")}
          style={{ ...TEXT_SIZES, backgroundColor: SLIDE_REGISTRY[id].ground } as CSSProperties}
        >
          <p
            id={text_id}
            className="sr-only"
            aria-live="polite"
            aria-atomic="true"
          >
            {announcement}
          </p>

          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-20 grid gap-2 px-3 pt-3 [--disc:var(--current-disc)] [--icon:var(--current-icon)] in-data-[top=neighbor]:[--disc:var(--neighbor-disc)] in-data-[top=neighbor]:[--icon:var(--neighbor-icon)]"
            style={{ ...get_colors("current", id), ...get_colors("neighbor", neighbor_id ?? id) } as CSSProperties}
          >
            <Progress_Bar
              total={slide_ids.length}
              current_index={current_index}
              progress_ref={progress_ref}
            />
            <div className="flex gap-2">
              {id !== "cover" && !is_question && (
                <Control_Button
                  label={t("player.share_slide")}
                  on_click={() => {
                    hold();
                    set_open_dialog("image");
                  }}
                >
                  <Share className="size-5" />
                </Control_Button>
              )}
              <div className="ms-auto flex gap-2">
                {!is_waiting && (
                  <Control_Button
                    label={is_paused ? t("player.resume") : t("player.pause")}
                    on_click={toggle_pause}
                  >
                    {is_paused ? <Play className="size-5 fill-current" /> : <Pause className="size-5 fill-current" />}
                  </Control_Button>
                )}
                <Control_Button
                  label={t("player.close")}
                  on_click={close_story}
                >
                  <X className="size-6" />
                </Control_Button>
              </div>
            </div>
          </div>

          <Navigation_Zones
            can_pause={!is_waiting}
            is_paused={is_paused}
            on_prev={go_prev}
            on_toggle_pause={toggle_pause}
            on_next={go_next}
            on_press={set_is_pressed}
          />

          {font_state !== "waiting" &&
            panels.map(({ index, place, is_ahead }) => (
              <Story_Panel
                key={slide_ids[index]}
                id={slide_ids[index] ?? "cover"}
                stats={stats}
                art={art}
                place={place}
                is_moving={neighbor !== null}
                is_opening={place === "current" && neighbor?.side === "behind"}
                is_ahead={is_ahead}
                is_paused={place === "current" && (is_paused || is_pressed || is_tab_hidden)}
                starts_still={is_paused || (place === "current" ? came_back : place === "before")}
                font_state={font_state}
                on_answer={handle_answer}
                on_private_choice={handle_private_choice}
                on_finish={index === slide_ids.length - 1 ? finish_story : null}
                on_open_link={hold}
                on_see_others={() => {
                  hold();
                  set_open_dialog("character");
                }}
              />
            ))}
        </div>
        <Side_Arrow
          leads_to="next"
          on_click={go_next}
        />
      </div>

      <Image_Dialog
        target={open_dialog === "image" ? { type: "slide", id } : null}
        stats={stats}
        on_close={() => set_open_dialog(null)}
      />
      <Character_Dialog
        is_open={open_dialog === "character"}
        characters={characters}
        character={character}
        stats={stats}
        on_close={() => set_open_dialog(null)}
      />
    </div>
  );
}

function Control_Button({ label, on_click, children }: { label: string; on_click: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={on_click}
      className={cn(
        "pointer-events-auto grid size-11 cursor-pointer place-items-center rounded-full bg-(--disc) text-(--icon) transition-transform active:scale-95 motion-reduce:transition-none",
        focus_ring,
      )}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

function Progress_Bar({
  total,
  current_index,
  progress_ref,
}: {
  total: number;
  current_index: number;
  progress_ref: Ref<HTMLDivElement>;
}) {
  return (
    <div
      aria-hidden="true"
      className="flex gap-1"
    >
      {Array.from({ length: total }, (_, index) => (
        <div
          key={index}
          className="h-1 flex-1 overflow-hidden rounded-full bg-(--disc)/28"
        >
          {index <= current_index && (
            <div
              key={index === current_index ? "current" : "seen"}
              ref={index === current_index ? progress_ref : undefined}
              className="h-full origin-left bg-(--disc) rtl:origin-right"
            />
          )}
        </div>
      ))}
    </div>
  );
}

function Navigation_Zones({
  can_pause,
  is_paused,
  on_prev,
  on_toggle_pause,
  on_next,
  on_press,
}: {
  can_pause: boolean;
  is_paused: boolean;
  on_prev: () => void;
  on_toggle_pause: () => void;
  on_next: () => void;
  /** Whether a finger or the mouse stays down. */
  on_press: (is_pressed: boolean) => void;
}) {
  const zone_class = cn(
    "absolute inset-y-0 w-1/3 cursor-pointer touch-manipulation select-none [-webkit-touch-callout:none]",
    zone_focus_ring,
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const was_long = useRef(false);

  const end_press = () => {
    if (timer.current) clearTimeout(timer.current);
    on_press(false);
  };
  const press_handlers = {
    onMouseDown: keep_focus,
    onPointerDown: () => {
      was_long.current = false;
      timer.current = setTimeout(() => {
        was_long.current = true;
        on_press(true);
      }, LONG_PRESS);
    },
    onPointerUp: end_press,
    onPointerLeave: end_press,
    onPointerCancel: end_press,
    onContextMenu: (event: MouseEvent) => was_long.current && event.preventDefault(),
  };
  const unless_long = (action: () => void) => (event: MouseEvent) => {
    const is_from_keyboard = event.detail === 0;
    if (is_from_keyboard || !was_long.current) action();
  };

  return (
    <>
      <button
        type="button"
        aria-label={t("player.previous_slide")}
        {...press_handlers}
        onClick={unless_long(on_prev)}
        className={cn(zone_class, "start-0")}
      />
      {can_pause && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          aria-label={is_paused ? t("player.resume") : t("player.pause")}
          {...press_handlers}
          onClick={unless_long(on_toggle_pause)}
          className={cn(zone_class, "start-1/3")}
        />
      )}
      <button
        type="button"
        aria-label={t("player.next_slide")}
        {...press_handlers}
        onClick={unless_long(on_next)}
        className={cn(zone_class, "end-0")}
      />
    </>
  );
}

/** Beside the framed story on large screens. The tap zones do the same, so assistive technology skips these. */
function Side_Arrow({
  leads_to,
  is_hidden = false,
  on_click,
}: {
  leads_to: "previous" | "next";
  is_hidden?: boolean;
  on_click: () => void;
}) {
  const Icon = leads_to === "previous" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      onMouseDown={keep_focus}
      onClick={on_click}
      className={cn(
        "hidden size-12 cursor-pointer place-items-center rounded-full text-white transition-colors hover:bg-white/15 story-frame:grid",
        is_hidden && "invisible",
      )}
    >
      <Icon className="size-8 rtl:-scale-x-100" />
    </button>
  );
}

/** A click would move the focus to the button, and Space would then press it again instead of pausing. */
function keep_focus(event: MouseEvent) {
  event.preventDefault();
}

/** The controls stay in their place while slides move, and take the colors of the slide that is below them. */
function get_colors(slide: "current" | "neighbor", id: Slide_Id) {
  const { controls, ground } = SLIDE_REGISTRY[id];
  const icon_on_paper = ground === PALETTE.blue ? PALETTE.blue : PALETTE.ink;
  return {
    [`--${slide}-disc`]: controls === "ink" ? PALETTE.ink : PALETTE.paper,
    [`--${slide}-icon`]: controls === "ink" ? PALETTE.paper : icon_on_paper,
  };
}

function get_duration(copy: Slide_Copy, more_texts?: string[]) {
  const reading_time = (count_words(copy, more_texts) / WORDS_PER_SECOND) * 1000 + TAKE_IN_TIME;
  return PICTURE_TIME + Math.max(MIN_READING_TIME, reading_time);
}

/** Moves text that is longer than the slide, wherever the focus is. */
function scroll_text(container: HTMLElement | null, direction: 1 | -1) {
  const text = container?.querySelector(":not([inert]) > [data-scrolls='true']");
  if (text && text !== document.activeElement) text.scrollBy({ top: direction * 60 });
}

function keep_focus_inside(container: HTMLElement, event: KeyboardEvent) {
  const focusable = Array.from(
    container.querySelectorAll<HTMLElement>("button:not([disabled]):not([tabindex='-1']), a[href], [tabindex='0']"),
  ).filter((element) => element.offsetParent !== null && !element.closest("[inert]"));
  const first = focusable[0];
  const last = focusable.at(-1);
  if (!first || !last) return;

  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !container.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}
