"use client";

import { MotionConfig } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { get_affected_areas } from "@/stores/schema_drift";
import { useData_store } from "@/stores/useData_store";
import { Animated_Background } from "./Animated_Background";
import { Slideshow_Validation_Error } from "./Slideshow_Validation_Error";

const SLIDE_PAUSE = 1000;
const SLIDE_PROGRESS_DURATION = 1000 * 5;

export default function Story_Slideshow() {
  const [current_index, set_current_index] = useState(0);
  const [is_paused, set_is_paused] = useState(false);
  const [progress, set_progress] = useState(0);

  const container_ref = useRef<HTMLDivElement>(null);
  const progress_ref = useRef(0);
  const animation_frame_ref = useRef<number | null>(null);
  const start_time_ref = useRef<number | null>(null);
  const paused_progress_ref = useRef(0);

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
      paused_progress_ref.current = 0;
      start_time_ref.current = null;
    } else {
      go_to_complete();
    }
  }, [current_index, slides.length, go_to_complete, update_progress]);

  const go_prev = useCallback(() => {
    if (current_index > 0) {
      set_current_index((prev) => prev - 1);
    }
    update_progress(0);
    paused_progress_ref.current = 0;
    start_time_ref.current = null;
  }, [current_index, update_progress]);

  const toggle_pause = useCallback(() => set_is_paused((prev) => !prev), []);

  useEffect(() => {
    container_ref.current?.focus();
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
    if (slides.length === 0) return;

    if (is_paused) {
      paused_progress_ref.current = progress_ref.current;
      if (animation_frame_ref.current) {
        cancelAnimationFrame(animation_frame_ref.current);
      }
      return;
    }

    start_time_ref.current = null;

    const animate = (timestamp: number) => {
      if (start_time_ref.current === null) {
        start_time_ref.current = timestamp;
      }

      const elapsed = timestamp - start_time_ref.current;
      const remaining_duration = SLIDE_PROGRESS_DURATION * (1 - paused_progress_ref.current / 100);
      const new_progress =
        paused_progress_ref.current + (elapsed / remaining_duration) * (100 - paused_progress_ref.current);

      if (new_progress >= 100) {
        update_progress(100);
        go_next();
      } else {
        update_progress(new_progress);
        animation_frame_ref.current = requestAnimationFrame(animate);
      }
    };

    const start_animation = () => {
      animation_frame_ref.current = requestAnimationFrame(animate);
    };

    if (paused_progress_ref.current === 0 && progress_ref.current === 0) {
      const pause_timer = setTimeout(start_animation, SLIDE_PAUSE);
      return () => {
        clearTimeout(pause_timer);
        if (animation_frame_ref.current) {
          cancelAnimationFrame(animation_frame_ref.current);
        }
      };
    } else {
      start_animation();
      return () => {
        if (animation_frame_ref.current) {
          cancelAnimationFrame(animation_frame_ref.current);
        }
      };
    }
  }, [current_index, is_paused, go_next, slides.length, update_progress]);

  if (slides.length === 0) {
    return <Slideshow_Validation_Error affected_areas={get_affected_areas(schema_issues)} />;
  }

  const current_slide = slides[current_index];
  const invert_colors = current_index == 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-[100dvh]">
        <div
          ref={container_ref}
          role="dialog"
          aria-modal="true"
          aria-label="Your TikTok Wrapped"
          tabIndex={-1}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black outline-none"
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden">
            <Animated_Background slide_id={current_slide.id} />

            <div className="relative z-10 flex flex-1 flex-col">
              <Progress_Bar
                total={slides.length}
                current_index={current_index}
                progress={progress}
              />
              <p
                className="sr-only"
                aria-live="polite"
              >
                Slide {current_index + 1} of {slides.length}
              </p>

              <Slide_Content>{current_slide.content}</Slide_Content>
              <Navigation_Zones
                is_paused={is_paused}
                on_prev={go_prev}
                on_toggle_pause={toggle_pause}
                on_next={go_next}
              />
              <Navigation_Hints
                show_prev={current_index > 0}
                invert_colors={invert_colors}
              />
              <Close_Button
                on_click={go_to_complete}
                invert_colors={invert_colors}
              />
              <Status_Text
                is_paused={is_paused}
                invert_colors={invert_colors}
              />
            </div>
          </div>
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
  const zone_class =
    "absolute inset-y-0 w-1/3 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:ring-inset";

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

function Progress_Bar({ total, current_index, progress }: { total: number; current_index: number; progress: number }) {
  const invert_colors = current_index === 0;

  return (
    <div className="flex gap-1 p-4">
      {Array.from({ length: total }).map((_, index) => (
        <div
          key={index}
          className={cn("h-1 flex-1 overflow-hidden rounded-full", invert_colors ? "bg-black/30" : "bg-white/30")}
        >
          <div
            className={cn("h-full", invert_colors ? "bg-black" : "bg-white")}
            style={{
              width: index < current_index ? "100%" : index === current_index ? `${progress}%` : "0%",
              transition: index === current_index ? "none" : "width 300ms",
            }}
          />
        </div>
      ))}
    </div>
  );
}

function Close_Button({ on_click, invert_colors }: { on_click: () => void; invert_colors: boolean }) {
  return (
    <button
      type="button"
      aria-label="Close slideshow"
      onClick={on_click}
      className={cn(
        "absolute top-4 right-4 z-10 rounded-full p-2 hover:cursor-pointer focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none",
        invert_colors
          ? "text-black/80 hover:bg-black/20 hover:text-black"
          : "text-white/80 hover:bg-white/20 hover:text-white",
      )}
    >
      <X
        className="h-6 w-6"
        aria-hidden="true"
      />
    </button>
  );
}

function Slide_Content({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col items-center justify-center px-6 text-center text-white">{children}</div>;
}

function Navigation_Hints({ show_prev, invert_colors }: { show_prev: boolean; invert_colors: boolean }) {
  return (
    <>
      <div className="pointer-events-none absolute inset-y-0 left-1 flex items-center">
        <ChevronLeft
          className={cn("h-8 w-8", show_prev ? "" : "opacity-0", invert_colors ? "text-black/50" : "text-white/50")}
        />
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-1 flex items-center">
        <ChevronRight className={cn("h-8 w-8", invert_colors ? "text-black/50" : "text-white/50")} />
      </div>
    </>
  );
}

function Status_Text({ is_paused, invert_colors }: { is_paused: boolean; invert_colors?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none p-4 text-center text-sm", invert_colors ? "text-black/80" : "text-white/80")}
    >
      {is_paused ? "Paused - tap the center or press Space to resume" : "Tap or use the arrow keys to navigate"}
    </div>
  );
}

function keep_focus_inside(container: HTMLElement, event: KeyboardEvent) {
  const focusable = Array.from(container.querySelectorAll<HTMLElement>("button:not([disabled])"));
  if (focusable.length === 0) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;

  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !container.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}
