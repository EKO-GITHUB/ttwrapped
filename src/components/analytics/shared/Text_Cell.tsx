"use client";

import { useCallback, useState } from "react";
import { t } from "@/i18n/texts";
import { cn } from "@/lib/utils";

/**
 * Long text in a table cell: wraps within a readable measure, shows two lines, and offers "Show more" when the text
 * is cut, so the full text never depends on hover. The cell keeps at least 10rem so a column of it stays readable. The
 * element that cuts the text has the direction and alignment of the text, or the "…" is lost or at the wrong side, and is
 * only as wide as the text, so that a short one stays on the side of the page.
 */
export default function Text_Cell({ text, className }: { text: string; className?: string }) {
  const [is_expanded, set_is_expanded] = useState(false);
  const [is_clamped, set_is_clamped] = useState(false);

  const measure_ref = useCallback((element: HTMLSpanElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(() => set_is_clamped(element.scrollHeight > element.clientHeight + 1));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <span className="block max-w-prose min-w-40">
      <span
        ref={measure_ref}
        dir="auto"
        className={cn(
          "block w-fit max-w-full text-start wrap-anywhere whitespace-pre-line",
          !is_expanded && "line-clamp-2",
          className,
        )}
      >
        {text}
      </span>
      {(is_clamped || is_expanded) && (
        <button
          type="button"
          aria-expanded={is_expanded}
          onClick={() => set_is_expanded((previous) => !previous)}
          className="mt-0.5 inline-flex min-h-6 items-center rounded-sm text-xs font-medium text-primary hover:underline pointer-coarse:min-h-9"
        >
          {t(is_expanded ? "shared.text_show_less" : "shared.text_show_more")}
        </button>
      )}
    </span>
  );
}
