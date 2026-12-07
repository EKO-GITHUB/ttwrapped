"use client";

import { useCallback, useState } from "react";
import { is_rtl } from "@/i18n/texts";

type Scroll_Edges = { can_scroll_start: boolean; can_scroll_end: boolean };

const NO_SCROLL: Scroll_Edges = { can_scroll_start: false, can_scroll_end: false };

/**
 * Tracks whether a horizontal scroller has content hidden before or after its visible part, so the caller can show a
 * scroll cue and make the scroller focusable only while it actually scrolls. Attach `ref` to the scrolling element;
 * with `start_at_end`, it opens scrolled to the end (the newest weeks of a calendar).
 */
export function useScroll_Edges({ start_at_end = false }: { start_at_end?: boolean } = {}) {
  const [edges, set_edges] = useState<Scroll_Edges>(NO_SCROLL);

  const ref = useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;

      const update = () => {
        const max_scroll = element.scrollWidth - element.clientWidth;
        // From right to left, `scrollLeft` counts down from 0.
        const scrolled = Math.abs(element.scrollLeft);
        const next = { can_scroll_start: scrolled > 1, can_scroll_end: scrolled < max_scroll - 1 };
        set_edges((previous) =>
          previous.can_scroll_start === next.can_scroll_start && previous.can_scroll_end === next.can_scroll_end
            ? previous
            : next,
        );
      };

      if (start_at_end) element.scrollLeft = is_rtl() ? -element.scrollWidth : element.scrollWidth;

      const observer = new ResizeObserver(update);
      observer.observe(element);
      if (element.firstElementChild) observer.observe(element.firstElementChild);
      element.addEventListener("scroll", update, { passive: true });

      return () => {
        observer.disconnect();
        element.removeEventListener("scroll", update);
      };
    },
    [start_at_end],
  );

  return { ref, ...edges };
}
