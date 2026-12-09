export const INSTRUCTIONS_ID = "instructions";

/** For where a link to #instructions would take something else out of the address, or the instructions were just added. */
export function show_instructions() {
  const instructions = document.getElementById(INSTRUCTIONS_ID);
  instructions?.scrollIntoView();
  instructions?.focus({ preventScroll: true });
}
