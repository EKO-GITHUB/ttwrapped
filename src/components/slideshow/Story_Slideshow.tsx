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
import { Slide_Button, Slide_Link, Story_Slide } from "@/components/slideshow/Story_Slide";
import { Time_Question } from "@/components/slideshow/Time_Question";
import { get_tiktok_link } from "@/components/slideshow/get_tiktok_link";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { SLIDE_REGISTRY } from "@/components/slideshow/slide_registry";
import { useCharacter_Art } from "@/components/slideshow/useCharacter_Art";
import { useCharacter, useSlide_Copy } from "@/components/slideshow/useStory";
import { useHeadline_Font } from "@/components/slideshow/useStory_Layout";
import { is_rtl, t } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import { get_areas_with_loss, get_empty_areas } from "@/stores/schema_drift";
import { STAT_SLIDE_SUBSECTIONS, Slide_Id } from "@/stores/slide_sources";
import { get_time_options } from "@/stores/story/number_text";
import {
  count_words,
  get_private_texts,
  get_search_ends_sentence,
  get_time_question,
  get_top_chat_sentence,
} from "@/stores/story/slide_copy";
import { join_sentences } from "@/stores/story/story_text";
import { Slide_Copy, Story_Stats, Time_Guess } from "@/stores/story/story_types";
import { USAGE_STUDY } from "@/stores/story/usage_study";
import { useData_store } from "@/stores/useData_store";
import { Slideshow_Validation_Error } from "./Slideshow_Validation_Error";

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
  const [pause_state, set_pause_state] = useState<Pause_State>("running");
  const [is_pressed, set_is_pressed] = useState(false);
  const [is_tab_hidden, set_is_tab_hidden] = useState(false);
  const [open_dialog, set_open_dialog] = useState<Open_Dialog>(null);

  const container_ref = useRef<HTMLDivElement>(null);
  const frame_ref = useRef<HTMLDivElement>(null);
  const progress_ref = useRef<HTMLDivElement>(null);
  const elapsed_ref = useRef(0);
  const text_id = useId();

  const time_guess = useData_store((state) => state.time_guess);
  const set_time_guess = useData_store((state) => state.set_time_guess);
  const uncovered_slides = useData_store((state) => state.uncovered_slides);
  const keeps_covered = useData_store((state) => state.keeps_covered);
  const set_uncovered = useData_store((state) => state.set_uncovered);
  const finish_story = useData_store((state) => state.finish_story);
  const close_story = useData_store((state) => state.close_story);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);

  const id = slide_ids[current_index] ?? "cover";
  const copy = useSlide_Copy(id, stats, "you");
  const { characters, character } = useCharacter(stats);
  const art = useCharacter_Art(character);
  const font_state = useHeadline_Font();

  const time_options = id === "time" && time_guess === null && stats.watch ? get_time_options(stats.watch) : null;
  const is_question = time_options !== null;
  const private_texts = copy.actions?.private ? get_private_texts(id, stats) : [];
  const is_revealed = private_texts.length > 0 && uncovered_slides.includes(id);
  const is_choice = private_texts.length > 0 && !is_revealed && !keeps_covered;
  const is_last = current_index === slide_ids.length - 1;
  const is_waiting = is_question || is_last;
  const is_paused = pause_state !== "running";
  const is_stopped =
    is_paused || is_pressed || is_tab_hidden || is_waiting || open_dialog !== null || font_state === "waiting";
  // The bars' names are as much to read as the title itself. Other pictures can be understood without theirs.
  const more_texts = id === "title" ? copy.labels : is_revealed ? private_texts : [];
  const duration = get_duration(copy, more_texts) + (is_choice ? CHOICE_TIME : 0);
  const definition = SLIDE_REGISTRY[id];
  const colors = get_colors(definition.controls, definition.ground);

  const end_hold = () => set_pause_state((previous) => (previous === "held" ? "running" : previous));

  const go_to = (index: number) => {
    elapsed_ref.current = 0;
    end_hold();
    set_current_index(index);
  };

  const go_next = () => {
    if (current_index < slide_ids.length - 1) go_to(current_index + 1);
    else finish_story();
  };

  const go_prev = () => go_to(Math.max(0, current_index - 1));

  const toggle_pause = () => {
    if (!is_waiting) set_pause_state((previous) => (previous === "running" ? "paused" : "running"));
  };

  const hold = useCallback(() => {
    set_pause_state((previous) => (previous === "running" ? "held" : previous));
  }, []);

  const handle_answer = (guess: Time_Guess) => {
    elapsed_ref.current = 0;
    set_time_guess(guess);
    end_hold();
  };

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
    if (document.activeElement === document.body) container_ref.current?.focus();
  }, [current_index, time_guess, uncovered_slides, keeps_covered]);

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
    is_question ? read_question_aloud() : copy.read_aloud,
    current_index === 0 && t("player.keys"),
  ]);
  const shown_copy = is_revealed && id === "searches" ? { ...copy, note: undefined } : copy;

  return (
    <div className="h-[100dvh]">
      <div
        ref={container_ref}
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
          style={{ ...TEXT_SIZES, backgroundColor: definition.ground } as CSSProperties}
        >
          <p
            id={text_id}
            className="sr-only"
            aria-live="polite"
            aria-atomic="true"
          >
            {announcement}
          </p>

          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 grid gap-2 px-3 pt-3">
            <Progress_Bar
              total={slide_ids.length}
              current_index={current_index}
              color={colors.disc}
              progress_ref={progress_ref}
            />
            <div className="flex gap-2">
              {id !== "cover" && !is_question && (
                <Control_Button
                  label={t("player.share_slide")}
                  colors={colors}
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
                    colors={colors}
                    on_click={toggle_pause}
                  >
                    {is_paused ? <Play className="size-5 fill-current" /> : <Pause className="size-5 fill-current" />}
                  </Control_Button>
                )}
                <Control_Button
                  label={t("player.close")}
                  colors={colors}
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

          {time_options ? (
            <Time_Question
              options={time_options}
              stats={stats}
              frame_ref={frame_ref}
              on_answer={handle_answer}
            />
          ) : (
            font_state !== "waiting" && (
              <Story_Slide
                key={id}
                id={id}
                definition={definition}
                copy={shown_copy}
                stats={stats}
                frame_ref={frame_ref}
                art={art}
                terms={is_revealed && id === "searches" ? stats.searches?.top.map(({ term }) => term) : undefined}
                is_paused={is_paused || is_pressed || is_tab_hidden}
                starts_still={is_paused}
                font_state={font_state}
                revealed={
                  is_revealed && (
                    <Revealed
                      id={id}
                      stats={stats}
                    />
                  )
                }
                action={
                  <Slide_Action
                    id={id}
                    copy={copy}
                    stats={stats}
                    is_demo_mode={is_demo_mode}
                    is_choice={is_choice}
                    is_revealed={is_revealed}
                    on_private_choice={handle_private_choice}
                    on_finish={is_last ? finish_story : null}
                    on_open_link={hold}
                    on_see_others={() => {
                      hold();
                      set_open_dialog("character");
                    }}
                  />
                }
              />
            )
          )}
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

/** What a slide lets people do: open a video of theirs or the study, show what is covered, see other characters, or go on. */
function Slide_Action({
  id,
  copy,
  stats,
  is_demo_mode,
  is_choice,
  is_revealed,
  on_private_choice,
  on_finish,
  on_open_link,
  on_see_others,
}: {
  id: Slide_Id;
  copy: Slide_Copy;
  stats: Story_Stats;
  is_demo_mode: boolean;
  is_choice: boolean;
  is_revealed: boolean;
  on_private_choice: (is_uncovered: boolean) => void;
  /** null before the last slide. */
  on_finish: (() => void) | null;
  on_open_link: () => void;
  on_see_others: () => void;
}) {
  const color = "var(--action)";
  const text_color = "var(--action-text)";
  const actions = copy.actions ?? {};
  const href = is_demo_mode && id !== "crowd" ? null : get_slide_link(id, stats);

  if (actions.open && href) {
    return (
      <Slide_Link
        href={href}
        color={color}
        text_color={text_color}
        on_use={on_open_link}
      >
        {actions.open}
      </Slide_Link>
    );
  }
  if (actions.private) {
    const { show, keep, hide } = actions.private;
    return (
      <div className="flex flex-wrap gap-2">
        <Slide_Button
          color={color}
          text_color={text_color}
          on_use={() => on_private_choice(!is_revealed)}
        >
          {is_revealed ? hide : show}
        </Slide_Button>
        {is_choice && (
          <Slide_Button
            color={PALETTE.paper}
            text_color={PALETTE.ink}
            on_use={() => on_private_choice(false)}
          >
            {keep}
          </Slide_Button>
        )}
      </div>
    );
  }
  if (on_finish) {
    return (
      <div className="flex flex-wrap gap-2">
        <Slide_Button
          color={color}
          text_color={text_color}
          on_use={on_finish}
        >
          {t("player.see_cards")}
        </Slide_Button>
        {actions.others && (
          <Slide_Button
            color={PALETTE.paper}
            text_color={PALETTE.ink}
            on_use={on_see_others}
          >
            {actions.others}
          </Slide_Button>
        )}
      </div>
    );
  }
  return null;
}

/** Names, search terms and what somebody wrote are only in the page once they asked for them. */
function Revealed({ id, stats }: { id: Slide_Id; stats: Story_Stats }) {
  if (id === "comments") {
    return (
      <div role="status">
        {get_private_texts(id, stats).map((text, index) => (
          <p
            key={index}
            className="text-pretty break-words"
          >
            {text}
          </p>
        ))}
      </div>
    );
  }
  if (id === "chats") {
    const sentence = get_top_chat_sentence(stats);
    return (
      sentence && (
        <p
          role="status"
          className="break-words"
        >
          {sentence.before}
          <strong className="font-extrabold">{sentence.username}</strong>
          {sentence.after}
        </p>
      )
    );
  }
  if (id === "searches") {
    return (
      <>
        <p className="break-words">{get_search_ends_sentence(stats)}</p>
        <ol className="sr-only group-data-[has-picture=false]/slide:not-sr-only">
          {stats.searches?.top.map(({ term, days }) => (
            <li key={term}>{t("player.search_term", { term, count: days })}</li>
          ))}
        </ol>
      </>
    );
  }
  return null;
}

type Control_Colors = { disc: string; icon: string };

function Control_Button({
  label,
  colors,
  on_click,
  children,
}: {
  label: string;
  colors: Control_Colors;
  on_click: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={on_click}
      className={cn(
        "pointer-events-auto grid size-11 cursor-pointer place-items-center rounded-full transition-transform active:scale-95 motion-reduce:transition-none",
        focus_ring,
      )}
      style={{ backgroundColor: colors.disc, color: colors.icon }}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

function Progress_Bar({
  total,
  current_index,
  color,
  progress_ref,
}: {
  total: number;
  current_index: number;
  color: string;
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
          className="h-1 flex-1 overflow-hidden rounded-full"
          style={{ backgroundColor: `color-mix(in srgb, ${color} 28%, transparent)` }}
        >
          {index <= current_index && (
            <div
              key={index === current_index ? "current" : "seen"}
              ref={index === current_index ? progress_ref : undefined}
              className="h-full origin-left rtl:origin-right"
              style={{ backgroundColor: color }}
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

function get_colors(controls: "ink" | "paper", ground: string): Control_Colors {
  if (controls === "ink") return { disc: PALETTE.ink, icon: PALETTE.paper };
  return { disc: PALETTE.paper, icon: ground === PALETTE.blue ? PALETTE.blue : PALETTE.ink };
}

function get_slide_link(id: Slide_Id, { watch, likes }: Story_Stats) {
  if (id === "crowd") return USAGE_STUDY.link;
  if (id === "age") return get_tiktok_link(watch?.age.oldest?.link);
  if (id === "likes") return get_tiktok_link(likes?.oldest?.link);
  if (id === "again") return get_tiktok_link(watch?.comeback?.link);
  return id === "day" ? get_tiktok_link(watch?.busiest_day.first_link) : null;
}

function read_question_aloud() {
  const { kicker, question } = get_time_question();
  return t("player.question", { kicker, question });
}

function get_duration(copy: Slide_Copy, more_texts?: string[]) {
  const reading_time = (count_words(copy, more_texts) / WORDS_PER_SECOND) * 1000 + TAKE_IN_TIME;
  return PICTURE_TIME + Math.max(MIN_READING_TIME, reading_time);
}

/** Moves text that is longer than the slide, wherever the focus is. */
function scroll_text(container: HTMLElement | null, direction: 1 | -1) {
  const text = container?.querySelector("[data-scrolls='true']");
  if (text && text !== document.activeElement) text.scrollBy({ top: direction * 60 });
}

function keep_focus_inside(container: HTMLElement, event: KeyboardEvent) {
  const focusable = Array.from(
    container.querySelectorAll<HTMLElement>("button:not([disabled]):not([tabindex='-1']), a[href], [tabindex='0']"),
  ).filter((element) => element.offsetParent !== null);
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
