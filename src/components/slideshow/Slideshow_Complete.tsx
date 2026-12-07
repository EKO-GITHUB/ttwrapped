"use client";

import { AlertCircle, BarChart3, Download, Loader2, RotateCcw, Upload } from "lucide-react";
import { useRef, useState } from "react";
import Schema_Drift_Notice from "@/components/custom/Schema_Drift_Notice";
import { export_slide_as_image } from "@/components/slideshow/export_slide_as_image";
import { Button } from "@/components/ui/button";
import { pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";

type Download_State =
  | { status: "idle" }
  | { status: "running"; saved: number; total: number }
  | { status: "done"; total: number }
  | { status: "failed"; failed_index: number; total: number };

/** After the story: one primary handoff to the dashboard, with rewatching and downloading the slides as secondary. */
export default function Slideshow_Complete() {
  const [download_state, set_download_state] = useState<Download_State>({ status: "idle" });
  const download_button_ref = useRef<HTMLButtonElement>(null);

  const go_to_slideshow = useData_store((state) => state.go_to_slideshow);
  const go_to_dashboard = useData_store((state) => state.go_to_dashboard);
  const reset = useData_store((state) => state.reset);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const slides = useData_store((state) => state.slides);
  const set_is_exporting = useData_store((state) => state.set_is_exporting);

  const is_downloading = download_state.status === "running";

  const handle_download = async (start_index: number) => {
    if (is_downloading) return;

    const total = slides.length;
    if (total === 0) return;

    set_download_state({ status: "running", saved: start_index, total });
    set_is_exporting(true);

    try {
      for (const [index, slide] of slides.entries()) {
        if (index < start_index) continue;
        try {
          await export_slide_as_image(slide, index + 1);
        } catch (error) {
          console.error("Export failed:", error);
          set_download_state({ status: "failed", failed_index: index, total });
          return;
        }
        set_download_state({ status: "running", saved: index + 1, total });
      }
      set_download_state({ status: "done", total });
    } finally {
      set_is_exporting(false);
    }
  };

  const handle_retry = (failed_index: number) => {
    download_button_ref.current?.focus();
    void handle_download(failed_index);
  };

  return (
    <>
      <Schema_Drift_Notice
        asks_about_new_content
        className="mx-auto w-full max-w-lg"
      />
      <div className="mx-auto grid w-full max-w-lg gap-6 rounded-xl border border-border bg-card p-6 shadow-sm">
        <Button
          type="button"
          size="lg"
          onClick={go_to_dashboard}
          className="h-12 w-full text-base"
        >
          <BarChart3
            aria-hidden="true"
            className="size-5"
          />
          View your dashboard
        </Button>

        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              onClick={go_to_slideshow}
              className="h-11"
            >
              <RotateCcw aria-hidden="true" />
              Watch again
            </Button>
            <Button
              ref={download_button_ref}
              type="button"
              variant="outline"
              onClick={() => void handle_download(0)}
              aria-disabled={is_downloading}
              aria-busy={is_downloading}
              className={cn("h-11", is_downloading && "cursor-wait")}
            >
              {is_downloading ? (
                <Loader2
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
              ) : (
                <Download aria-hidden="true" />
              )}
              Download images
            </Button>
            {is_demo_mode && (
              <Button
                type="button"
                variant="outline"
                onClick={reset}
                className="h-11 sm:col-span-2"
              >
                <Upload aria-hidden="true" />
                Upload your data
              </Button>
            )}
          </div>
          <Download_Feedback
            download_state={download_state}
            on_retry={handle_retry}
          />
        </div>
      </div>
    </>
  );
}

function Download_Feedback({
  download_state,
  on_retry,
}: {
  download_state: Download_State;
  on_retry: (failed_index: number) => void;
}) {
  const percent =
    download_state.status === "running" ? Math.round((download_state.saved / download_state.total) * 100) : 0;

  return (
    <>
      {download_state.status === "running" && (
        <div
          aria-hidden="true"
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full origin-left bg-primary transition-transform duration-300 motion-reduce:transition-none"
            style={{ transform: `scaleX(${percent / 100})` }}
          />
        </div>
      )}
      <div
        role="status"
        className={cn(
          "text-sm tabular-nums",
          download_state.status === "failed" ? "text-destructive" : "text-muted-foreground",
          download_state.status === "idle" && "sr-only",
        )}
      >
        {download_state.status === "running" &&
          `Preparing images… ${percent}% (${download_state.saved} of ${download_state.total} saved)`}
        {download_state.status === "done" &&
          `Saved ${pluralize(download_state.total, "image", "images")} to your downloads.`}
        {download_state.status === "failed" && (
          <p className="flex items-start gap-2">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            {describe_failure(download_state.failed_index, download_state.total)}
          </p>
        )}
      </div>
      {download_state.status === "failed" && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => on_retry(download_state.failed_index)}
          className="justify-self-start"
        >
          <RotateCcw aria-hidden="true" />
          Try again
        </Button>
      )}
    </>
  );
}

function describe_failure(failed_index: number, total: number) {
  const failure = `Couldn't create image ${failed_index + 1} of ${total}.`;
  if (failed_index === 0) return `${failure} Nothing was saved.`;
  if (failed_index === 1) return `${failure} Image 1 was saved.`;
  return `${failure} Images 1–${failed_index} were saved.`;
}
