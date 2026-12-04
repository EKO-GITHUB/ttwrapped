"use client";

import { type ReactNode, useDeferredValue } from "react";

/**
 * Renders heavy children (a year-long heatmap plus a table) in a background render after the first paint, so a tab
 * switch responds at once. React commits nothing for the first pass and swaps the content in when it is ready; no
 * spinner flashes for the few milliseconds this takes.
 */
export default function DeferredRender({ children }: { children: ReactNode }) {
  const is_ready = useDeferredValue(true, false);
  return is_ready ? children : null;
}
