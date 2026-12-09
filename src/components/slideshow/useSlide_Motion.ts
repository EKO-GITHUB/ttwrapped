"use client";

import { RefObject, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { clamp, ease_out } from "@/components/slideshow/pictures/draw_helpers";
import { Box } from "@/components/slideshow/pictures/picture_types";
import { Direction, create_wheel_steps, get_swipe_direction } from "@/components/slideshow/swipe";
import { useReduced_Motion } from "@/hooks/useReduced_Motion";

/** The slide that is on screen together with the current one while they move. */
export type Neighbor = {
  index: number;
  /** "behind" while the new slide opens over it. */
  side: "before" | "after" | "behind";
  /** A finger is pulling it in, so it hasn't been opened yet. Otherwise it was the current one until now. */
  is_ahead: boolean;
};

type Slide_Motion_Options = {
  container_ref: RefObject<HTMLElement | null>;
  frame_ref: RefObject<HTMLElement | null>;
  current_index: number;
  /** The slide a finger can pull in, or null where there is none. */
  get_index: (direction: Direction) => number | null;
  is_off: boolean;
  on_go: (direction: Direction) => void;
};

type Gesture = { x: number; y: number; last_y: number; last_time: number; speed: number | null; is_drag: boolean };

/** In ms, for the whole height. The picture of the new slide starts to move after it. */
const MOVE_TIME = 320;
const MIN_MOVE_TIME = 160;
/** In ms, for a slide that opens from a part of the one before. */
const OPENING_TIME = 480;
/** In px. A finger that moves less is still tapping. */
const DRAG_STARTS_AT = 8;
/** In ms. A finger that rested this long before it was lifted didn't flick. */
const REST = 80;
/** Where no slide follows, the last one or a question still gives way a little. */
const RESISTANCE = 0.2;
/** The middle of the buttons at the top, in px. */
const CONTROLS_AT = 40;
const WINDOW_CORNER = 24;

/**
 * Moves the slides up and down: with a finger, and by itself after a tap, a key, the wheel or when a slide's time is up.
 * `--slide-offset` on the frame is how far the current slide is from its place. It is written straight to the page, since
 * React would render both slides for every step.
 */
export function useSlide_Motion({
  container_ref,
  frame_ref,
  current_index,
  get_index,
  is_off,
  on_go,
}: Slide_Motion_Options) {
  const prefers_reduced_motion = useReduced_Motion();
  const [neighbor, set_neighbor] = useState<Neighbor | null>(null);
  const [is_touched, set_is_touched] = useState(false);
  const offset_ref = useRef(0);
  const spot_ref = useRef<Box | null>(null);
  const animation_ref = useRef(0);
  const gesture_ref = useRef<Gesture | null>(null);
  const was_dragged_ref = useRef(false);

  const place = (offset: number) => {
    const frame = frame_ref.current;
    if (!frame) return;
    const is_neighbor_at_top = offset > CONTROLS_AT || offset < CONTROLS_AT - frame.clientHeight;
    offset_ref.current = offset;
    frame.style.setProperty("--slide-offset", `${offset}px`);
    frame.dataset.top = is_neighbor_at_top ? "neighbor" : "current";
  };

  /** 1 is as small as the part the slide opens from, 0 as large as the frame. */
  const place_window = (closed: number) => {
    const frame = frame_ref.current;
    if (!frame || !spot_ref.current) return;
    const { x, y, w, h } = spot_ref.current;
    const edges = [y, frame.clientWidth - x - w, frame.clientHeight - y - h, x].map((edge) => `${edge * closed}px`);
    frame.style.setProperty("--slide-window", `inset(${edges.join(" ")} round ${WINDOW_CORNER * closed}px)`);
    frame.style.setProperty("--slide-closed", `${closed}`);
    frame.dataset.top = y * closed > CONTROLS_AT ? "neighbor" : "current";
  };

  const animate = (duration: number, show: (progress: number) => void) => {
    cancelAnimationFrame(animation_ref.current);
    let start: number | null = null;
    animation_ref.current = requestAnimationFrame(function step(timestamp) {
      start ??= timestamp;
      const progress = Math.min(1, (timestamp - start) / duration);
      show(progress);
      if (progress < 1) animation_ref.current = requestAnimationFrame(step);
      else set_neighbor(null);
    });
  };

  const settle = () => {
    const from = offset_ref.current;
    const part = Math.min(1, Math.abs(from) / (frame_ref.current?.clientHeight || 1));
    const duration = MIN_MOVE_TIME + (MOVE_TIME - MIN_MOVE_TIME) * part;
    animate(duration, (progress) => place(from * (1 - ease_out(progress))));
  };

  /** To be called together with the change of `current_index`. `can_open`: from the part its picture marked, if it did. */
  const leave_slide = (direction: Direction, can_open = false) => {
    if (prefers_reduced_motion) return;
    const is_drag = gesture_ref.current?.is_drag ?? false;
    spot_ref.current = can_open && !is_drag && offset_ref.current === 0 ? find_spot(frame_ref.current) : null;
    if (spot_ref.current) {
      set_neighbor({ index: current_index, side: "behind", is_ahead: false });
      return;
    }
    offset_ref.current = (is_drag ? offset_ref.current : 0) + direction * (frame_ref.current?.clientHeight ?? 0);
    set_neighbor({ index: current_index, side: direction === 1 ? "before" : "after", is_ahead: false });
  };

  const handle_slide_change = useEffectEvent(() => {
    if (spot_ref.current) {
      place_window(1);
      animate(OPENING_TIME, (progress) => place_window(1 - ease_in_out(progress)));
    } else if (offset_ref.current !== 0) {
      place(offset_ref.current);
      settle();
    }
  });

  useLayoutEffect(() => handle_slide_change(), [current_index]);

  const pull = (distance: number) => {
    const direction = distance < 0 ? 1 : -1;
    const index = get_index(direction);
    place(index !== null ? distance : Math.min(0, distance * RESISTANCE));
    set_neighbor((previous) => {
      if (index === null) return null;
      if (previous?.is_ahead && previous.index === index) return previous;
      return { index, side: direction === 1 ? "after" : "before", is_ahead: true };
    });
  };

  const handle_touch_start = useEffectEvent((event: TouchEvent) => {
    const touch = event.touches[0];
    const is_zoomed = (window.visualViewport?.scale ?? 1) > 1.01;
    if (gesture_ref.current?.is_drag) end_drag(null);
    const is_gesture = touch !== undefined && event.touches.length === 1 && !is_off && !is_zoomed;
    // The story stops at once: if the slide changed now, the touched element would be gone, and its later events too.
    set_is_touched(is_gesture);
    gesture_ref.current = is_gesture
      ? {
          x: touch.clientX,
          y: touch.clientY,
          last_y: touch.clientY,
          last_time: event.timeStamp,
          speed: null,
          is_drag: false,
        }
      : null;
  });

  const handle_touch_move = useEffectEvent((event: TouchEvent) => {
    const gesture = gesture_ref.current;
    const touch = event.touches[0];
    if (!gesture || !touch) return;
    const [x, y] = [touch.clientX - gesture.x, touch.clientY - gesture.y];

    if (!gesture.is_drag) {
      const is_sideways = Math.abs(x) > Math.abs(y);
      if (is_sideways || can_text_scroll(event.target, -y)) {
        if (Math.max(Math.abs(x), Math.abs(y)) >= DRAG_STARTS_AT) gesture_ref.current = null;
        return;
      }
    }
    // Otherwise browsers scroll the page or, when it is pulled down, load it again, and the file is gone.
    if (event.cancelable) event.preventDefault();
    if (!gesture.is_drag) {
      if (Math.abs(y) < DRAG_STARTS_AT) return;
      gesture.is_drag = true;
      gesture.y += Math.sign(y) * DRAG_STARTS_AT;
      was_dragged_ref.current = true;
      cancelAnimationFrame(animation_ref.current);
    }

    const time = Math.max(1, event.timeStamp - gesture.last_time);
    const speed = (touch.clientY - gesture.last_y) / time;
    gesture.speed = gesture.speed === null ? speed : (gesture.speed + speed) / 2;
    gesture.last_y = touch.clientY;
    gesture.last_time = event.timeStamp;
    if (!prefers_reduced_motion) pull(touch.clientY - gesture.y);
  });

  const end_drag = (direction: Direction | null) => {
    if (direction !== null) on_go(direction);
    gesture_ref.current = null;
    // After a change of slides, this starts again from where they are then.
    settle();
  };

  const handle_touch_end = useEffectEvent((event: TouchEvent) => {
    const gesture = gesture_ref.current;
    set_is_touched(false);
    if (!gesture?.is_drag) {
      gesture_ref.current = null;
      return;
    }
    const speed = event.timeStamp - gesture.last_time > REST ? 0 : (gesture.speed ?? 0);
    const height = frame_ref.current?.clientHeight ?? 0;
    end_drag(event.type === "touchend" ? get_swipe_direction(gesture.last_y - gesture.y, speed, height) : null);
  });

  const handle_wheel_step = useEffectEvent((direction: Direction) => {
    if (!is_off) on_go(direction);
  });

  useEffect(() => {
    const container = container_ref.current;
    if (!container) return;
    const on_touch_start = (event: TouchEvent) => handle_touch_start(event);
    const on_touch_move = (event: TouchEvent) => handle_touch_move(event);
    const on_touch_end = (event: TouchEvent) => handle_touch_end(event);
    const read_wheel = create_wheel_steps();
    const on_wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const delta = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : Math.sign(event.deltaY) * 100;
      const is_for_text = can_text_scroll(event.target, delta);
      // The page behind the story would scroll.
      if (!is_for_text) event.preventDefault();
      const direction = read_wheel(delta, event.timeStamp, is_for_text);
      if (direction) handle_wheel_step(direction);
    };
    const on_pointer_down = () => {
      was_dragged_ref.current = false;
    };
    // Some browsers send a click after a finger was dragged.
    const on_click = (event: MouseEvent) => {
      if (!was_dragged_ref.current) return;
      event.preventDefault();
      event.stopPropagation();
    };

    container.addEventListener("touchstart", on_touch_start, { passive: true });
    container.addEventListener("touchmove", on_touch_move, { passive: false });
    container.addEventListener("touchend", on_touch_end);
    container.addEventListener("touchcancel", on_touch_end);
    container.addEventListener("wheel", on_wheel, { passive: false });
    container.addEventListener("pointerdown", on_pointer_down, { capture: true });
    container.addEventListener("click", on_click, { capture: true });
    return () => {
      cancelAnimationFrame(animation_ref.current);
      container.removeEventListener("touchstart", on_touch_start);
      container.removeEventListener("touchmove", on_touch_move);
      container.removeEventListener("touchend", on_touch_end);
      container.removeEventListener("touchcancel", on_touch_end);
      container.removeEventListener("wheel", on_wheel);
      container.removeEventListener("pointerdown", on_pointer_down, { capture: true });
      container.removeEventListener("click", on_click, { capture: true });
    };
  }, [container_ref]);

  return { neighbor, is_touched, leave_slide };
}

/** Where the picture of the current slide has the part that the next one can open from. */
function find_spot(frame: HTMLElement | null): Box | null {
  const canvas = frame?.querySelector<HTMLElement>("[data-spot]");
  if (!canvas?.dataset.spot) return null;
  const spot: Box = JSON.parse(canvas.dataset.spot);
  return { ...spot, x: spot.x + canvas.offsetLeft, y: spot.y + canvas.offsetTop };
}

function ease_in_out(value: number) {
  const part = clamp(value);
  return part * part * (3 - 2 * part);
}

/** Text that is longer than its slide scrolls first, and only at its end does the slide change. */
function can_text_scroll(target: EventTarget | null, distance: number) {
  const text = target instanceof Element ? target.closest("[data-scrolls='true']") : null;
  if (!text) return false;
  return distance > 0 ? text.scrollTop + text.clientHeight < text.scrollHeight - 1 : text.scrollTop > 0;
}
