"use client";

import { createContext, useContext } from "react";

/** True while the story is paused or its tab is hidden: backgrounds and other ambient motion hold still until it plays. */
export const Slide_Motion_Paused_Context = createContext(false);

export function useSlide_Motion_Paused() {
  return useContext(Slide_Motion_Paused_Context);
}
