/** 1 leads to the next slide, -1 to the previous one. */
export type Direction = 1 | -1;

/** As a part of the slide's height. */
const FAR_ENOUGH = 0.18;
/** In px per ms. A short, quick swipe counts too, and one that ends the other way was taken back. */
const FLICK_SPEED = 0.35;

/** Distance and speed of the finger when it is lifted, both positive downwards. */
export function get_swipe_direction(distance: number, speed: number, height: number): Direction | null {
  const is_flick = Math.abs(speed) >= FLICK_SPEED;
  const is_meant = is_flick ? speed * distance > 0 : Math.abs(distance) >= FAR_ENOUGH * height;
  if (!is_meant) return null;
  return distance < 0 ? 1 : -1;
}

/** A touchpad goes on sending after the fingers are gone. Only after a pause this long, in ms, scrolling starts anew. */
const WHEEL_PAUSE = 150;
/** In px. Fingers that only rest on a touchpad move it a little. */
const MIN_WHEEL_DISTANCE = 30;

/** Turns the events of a mouse wheel or a touchpad into steps, one each time somebody scrolls. */
export function create_wheel_steps() {
  let last_time = -Infinity;
  let distance = 0;
  let is_used = false;

  /** `is_for_text`: the event scrolls a long text, so the rest of the same movement doesn't change the slide either. */
  return (delta: number, time: number, is_for_text = false): Direction | null => {
    if (time - last_time > WHEEL_PAUSE) {
      distance = 0;
      is_used = false;
    }
    last_time = time;
    distance += delta;
    if (is_for_text) is_used = true;
    if (is_used || Math.abs(distance) < MIN_WHEEL_DISTANCE) return null;
    is_used = true;
    return distance > 0 ? 1 : -1;
  };
}
