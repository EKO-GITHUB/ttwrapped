"use client";

import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Long text in a table cell: wraps within a readable measure, shows two lines, and offers "Show more" when the text
 * is cut, so the full text never depends on hover. The cell keeps at least 10rem so a column of it stays readable.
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
        className={cn("block wrap-anywhere whitespace-pre-line", !is_expanded && "line-clamp-2", className)}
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
          {is_expanded ? "Show less" : "Show more"}
        </button>
      )}
    </span>
  );
}
