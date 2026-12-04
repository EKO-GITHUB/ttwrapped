import { cn } from "@/lib/utils";

/**
 * Scrims keep white slide text and controls legible over the bright and busy parts of the backgrounds. They are plain
 * rgba gradients because html2canvas misreads Tailwind's `in oklab` gradients, and exported images draw them too.
 * They don't repeat, and an edge scrim covers the whole slide, because html2canvas draws a seam where a gradient tile
 * ends.
 */
export const TEXT_SCRIM =
  "bg-no-repeat bg-[radial-gradient(closest-side,rgba(0,0,0,0.5),rgba(0,0,0,0.35)_55%,rgba(0,0,0,0))]";

export function Edge_Scrim({ side }: { side: "top" | "bottom" }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 bg-no-repeat",
        side === "top"
          ? "bg-[linear-gradient(to_bottom,rgba(0,0,0,0.7),rgba(0,0,0,0.3)_64px,rgba(0,0,0,0)_128px)]"
          : "bg-[linear-gradient(to_top,rgba(0,0,0,0.75),rgba(0,0,0,0.3)_64px,rgba(0,0,0,0)_128px)]",
      )}
    />
  );
}
