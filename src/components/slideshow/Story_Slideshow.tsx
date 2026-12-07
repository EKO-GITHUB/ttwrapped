"use client";

import { MotionConfig } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Edge_Scrim, TEXT_SCRIM } from "@/components/slideshow/Slide_Scrims";
import { LIGHT_SLIDE_IDS } from "@/components/slideshow/export_slide_as_image";
import { Slide_Motion_Paused_Context } from "@/components/slideshow/useSlide_Motion_Paused";
import { cn } from "@/lib/utils";
import { get_areas_with_loss, get_empty_areas } from "@/stores/schema_drift";
import { STAT_SLIDE_SUBSECTIONS } from "@/stores/slide_sources";
import { useData_store } from "@/stores/useData_store";
import { Animated_Background } from "./Animated_Background";
import { Slideshow_Validation_Error } from "./Slideshow_Validation_Error";

/** A slide lasts its word count read at 3 words per second plus 2 s to take in the number, within these bounds. */
const MIN_SLIDE_DURATION = 5000;
const MAX_SLIDE_DURATION = 15000;
const WORDS_PER_SECOND = 3;
const TAKE_IN_TIME = 2000;

/** The most time one animation frame may add, so a stalled or throttled tab never jumps ahead. */
const MAX_FRAME_TIME = 100;

/** A white outline between two dark rings, visible on the white welcome surround and on every dark background. */
const control_focus_ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-white focus-visible:shadow-[0_0_0_6px_rgba(0,0,0,0.85)]";
const zone_focus_ring =
  "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid focus-visible:outline-white focus-visible:shadow-[inset_0_0_0_6px_rgba(0,0,0,0.85)]";

/** Pause and close: white icons on a dark disc that stays at 4.5:1 or more even over the white welcome surround. */
const control_button_class = cn(
  "pointer-events-auto grid size-11 cursor-pointer place-items-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80",
  control_focus_ring,
);

/**
 * The story card. Phones show it full-bleed; wider screens frame it at 9:16 (the shape of the exported images), centered
 * on a neutral surround. Background, scrims, progress bar, controls and tap zones all live inside it, and it is the
 * container the slide type scale sizes against.
 */
const story_frame_class =
  "@container relative flex h-full w-full flex-col overflow-hidden story-frame:h-[min(100dvh_-_2rem,848px)] story-frame:w-[calc(min(100dvh_-_2rem,848px)*9/16)] story-frame:rounded-2xl story-frame:ring-1 story-frame:ring-white/15";

export default function Story_Slideshow() {
  const [current_index, set_current_index] = useState(0);
  const [is_paused, set_is_paused] = useState(false);
  const [is_tab_hidden, set_is_tab_hidden] = useState(false);
  const [progress, set_progress] = useState(0);

  const container_ref = useRef<HTMLDivElement>(null);
  const content_ref = useRef<HTMLDivElement>(null);
  const progress_ref = useRef(0);

  const slides = useData_store((state) => state.slides);
  const schema_issues = useData_store((state) => state.schema_issues);
  const go_to_complete = useData_store((state) => state.go_to_complete);

  const update_progress = useCallback((value: number) => {
    progress_ref.current = value;
    set_progress(value);
  }, []);

  const go_next = useCallback(() => {
    if (current_index < slides.length - 1) {
      set_current_index((prev) => prev + 1);
      update_progress(0);
    } else {
      go_to_complete();
    }
  }, [current_index, slides.length, go_to_complete, update_progress]);

  const go_prev = useCallback(() => {
    if (current_index > 0) {
      set_current_index((prev) => prev - 1);
    }
    update_progress(0);
  }, [current_index, update_progress]);

  const toggle_pause = useCallback(() => set_is_paused((prev) => !prev), []);

  useEffect(() => {
    container_ref.current?.focus();
  }, []);

  useEffect(() => {
    const handle_visibility_change = () => set_is_tab_hidden(document.hidden);

    document.addEventListener("visibilitychange", handle_visibility_change);
    return () => document.removeEventListener("visibilitychange", handle_visibility_change);
  }, []);

  useEffect(() => {
    const handle_key_down = (event: KeyboardEvent) => {
      const on_button = event.target instanceof HTMLButtonElement;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        go_next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        go_prev();
      } else if (event.key === " " && !on_button) {
        event.preventDefault();
        toggle_pause();
      } else if (event.key === "Escape") {
        go_to_complete();
      } else if (event.key === "Tab" && container_ref.current) {
        keep_focus_inside(container_ref.current, event);
      }
    };

    window.addEventListener("keydown", handle_key_down);
    return () => window.removeEventListener("keydown", handle_key_down);
  }, [go_next, go_prev, go_to_complete, toggle_pause]);

  useEffect(() => {
    if (slides.length === 0 || is_paused || is_tab_hidden) return;

    const duration = get_reading_duration(content_ref.current);
    let last_timestamp: number | null = null;
    let animation_frame = 0;

    const animate = (timestamp: number) => {
      const elapsed = last_timestamp === null ? 0 : Math.min(timestamp - last_timestamp, MAX_FRAME_TIME);
      last_timestamp = timestamp;

      const new_progress = progress_ref.current + (elapsed / duration) * 100;

      if (new_progress >= 100) {
        update_progress(100);
        go_next();
      } else {
        update_progress(new_progress);
        animation_frame = requestAnimationFrame(animate);
      }
    };

    animation_frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animation_frame);
  }, [current_index, is_paused, is_tab_hidden, go_next, slides.length, update_progress]);

  const current_slide = slides[current_index];
  if (!current_slide) {
    return (
      <Slideshow_Validation_Error
        affected_areas={get_areas_with_loss(schema_issues, "all")}
        empty_areas={get_empty_areas(schema_issues, STAT_SLIDE_SUBSECTIONS)}
      />
    );
  }

  const is_light = LIGHT_SLIDE_IDS.has(current_slide.id);

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-[100dvh]">
        <div
          ref={container_ref}
          role="dialog"
          aria-modal="true"
          aria-label="Your TikTok Wrapped"
          tabIndex={-1}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black outline-none story-frame:bg-neutral-900"
        >
          <Slide_Motion_Paused_Context value={is_paused || is_tab_hidden}>
            <div className={story_frame_class}>
              <Animated_Background slide_id={current_slide.id} />
              {!is_light && (
                <>
                  <Edge_Scrim side="top" />
                  <Edge_Scrim side="bottom" />
                </>
              )}

              <div className="relative z-10 flex min-h-0 flex-1 flex-col">
                <div className="pointer-events-none relative z-20 grid gap-2 px-3 pt-3">
                  <Progress_Bar
                    total={slides.length}
                    current_index={current_index}
                    progress={progress}
                    is_light={is_light}
                  />
                  <div className="flex justify-end gap-2">
                    <Pause_Button
                      is_paused={is_paused}
                      on_click={toggle_pause}
                    />
                    <Close_Button on_click={go_to_complete} />
                  </div>
                </div>
                <p
                  className="sr-only"
                  aria-live="polite"
                >
                  Slide {current_index + 1} of {slides.length}
                </p>

                <Slide_Content
                  content_ref={content_ref}
                  has_scrim={!is_light}
                >
                  {current_slide.content}
                </Slide_Content>
                <Navigation_Zones
                  is_paused={is_paused}
                  on_prev={go_prev}
                  on_toggle_pause={toggle_pause}
                  on_next={go_next}
                />
                <Navigation_Hints
                  show_prev={current_index > 0}
                  is_light={is_light}
                />
                <Status_Text
                  is_paused={is_paused}
                  is_light={is_light}
                />
              </div>
            </div>
          </Slide_Motion_Paused_Context>
        </div>
      </div>
    </MotionConfig>
  );
}

function Navigation_Zones({
  is_paused,
  on_prev,
  on_toggle_pause,
  on_next,
}: {
  is_paused: boolean;
  on_prev: () => void;
  on_toggle_pause: () => void;
  on_next: () => void;
}) {
  const zone_class = cn("absolute inset-y-0 w-1/3 cursor-pointer", zone_focus_ring);

  return (
    <>
      <button
        type="button"
        aria-label="Previous slide"
        onClick={on_prev}
        className={cn(zone_class, "left-0")}
      />
      <button
        type="button"
        aria-label={is_paused ? "Resume slideshow" : "Pause slideshow"}
        onClick={on_toggle_pause}
        className={cn(zone_class, "left-1/3")}
      />
      <button
        type="button"
        aria-label="Next slide"
        onClick={on_next}
        className={cn(zone_class, "right-0")}
      />
    </>
  );
}

function Progress_Bar({
  total,
  current_index,
  progress,
  is_light,
}: {
  total: number;
  current_index: number;
  progress: number;
  is_light: boolean;
}) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: total }).map((_, index) => (
        <div
          key={index}
          className={cn("h-1 flex-1 overflow-hidden rounded-full", is_light ? "bg-black/30" : "bg-white/30")}
        >
          <div
            className={cn("h-full origin-left", is_light ? "bg-black" : "bg-white")}
            style={{
              transform: `scaleX(${index < current_index ? 1 : index === current_index ? progress / 100 : 0})`,
              transition: index === current_index ? "none" : "transform 300ms",
            }}
          />
        </div>
      ))}
    </div>
  );
}

function Pause_Button({ is_paused, on_click }: { is_paused: boolean; on_click: () => void }) {
  return (
    <button
      type="button"
      aria-label="Pause slideshow"
      aria-pressed={is_paused}
      onClick={on_click}
      className={control_button_class}
    >
      {is_paused ? (
        <Play
          className="size-5 fill-current"
          aria-hidden="true"
        />
      ) : (
        <Pause
          className="size-5 fill-current"
          aria-hidden="true"
        />
      )}
    </button>
  );
}

function Close_Button({ on_click }: { on_click: () => void }) {
  return (
    <button
      type="button"
      aria-label="Close slideshow"
      onClick={on_click}
      className={control_button_class}
    >
      <X
        className="size-6"
        aria-hidden="true"
      />
    </button>
  );
}

function Slide_Content({
  content_ref,
  has_scrim,
  children,
}: {
  content_ref: React.Ref<HTMLDivElement>;
  has_scrim: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      ref={content_ref}
      className={cn(
        "flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-4 text-center text-white",
        has_scrim && TEXT_SCRIM,
      )}
    >
      {children}
    </div>
  );
}

function Navigation_Hints({ show_prev, is_light }: { show_prev: boolean; is_light: boolean }) {
  return (
    <>
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center">
        <ChevronLeft
          aria-hidden="true"
          className={cn("size-6", show_prev ? "" : "opacity-0", is_light ? "text-black/50" : "text-white/50")}
        />
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center">
        <ChevronRight
          aria-hidden="true"
          className={cn("size-6", is_light ? "text-black/50" : "text-white/50")}
        />
      </div>
    </>
  );
}

function Status_Text({ is_paused, is_light }: { is_paused: boolean; is_light: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none px-4 pt-1 pb-3 text-center text-sm", is_light ? "text-black" : "text-white")}
    >
      {is_paused ? "Paused. Tap the center or press Space to resume" : "Tap the sides to move, the center to pause"}
    </div>
  );
}

function get_reading_duration(content: HTMLElement | null) {
  const word_count = content?.textContent?.split(/\s+/).filter(Boolean).length ?? 0;
  const reading_time = (word_count / WORDS_PER_SECOND) * 1000 + TAKE_IN_TIME;
  return Math.min(MAX_SLIDE_DURATION, Math.max(MIN_SLIDE_DURATION, reading_time));
}

function keep_focus_inside(container: HTMLElement, event: KeyboardEvent) {
  const focusable = Array.from(container.querySelectorAll<HTMLElement>("button:not([disabled])"));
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
