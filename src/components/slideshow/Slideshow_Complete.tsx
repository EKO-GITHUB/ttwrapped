"use client";

import { BarChart3, Download, RotateCcw, Upload } from "lucide-react";
import { useState } from "react";
import Schema_Drift_Notice from "@/components/custom/Schema_Drift_Notice";
import { export_slide_as_image } from "@/components/slideshow/export_slide_as_image";
import { useData_store } from "@/stores/useData_store";

export default function Slideshow_Complete() {
  const [is_downloading, set_is_downloading] = useState(false);
  const [download_progress, set_download_progress] = useState(0);

  const go_to_slideshow = useData_store((state) => state.go_to_slideshow);
  const go_to_dashboard = useData_store((state) => state.go_to_dashboard);
  const reset = useData_store((state) => state.reset);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const slides = useData_store((state) => state.slides);
  const set_is_exporting = useData_store((state) => state.set_is_exporting);

  const handle_download = async () => {
    if (!slides || slides.length === 0) return;

    set_is_downloading(true);
    set_download_progress(0);
    set_is_exporting(true);

    const slides_to_export = slides.filter((slide) => slide.id !== "complete");

    try {
      for (const [i, slide] of slides_to_export.entries()) {
        await export_slide_as_image(slide, i + 1);
        set_download_progress(((i + 1) / slides_to_export.length) * 100);
      }
    } catch (error) {
      console.error("Export failed:", error);
    } finally {
      set_is_exporting(false);
      set_is_downloading(false);
      set_download_progress(0);
    }
  };

  return (
    <>
      <Schema_Drift_Notice className="mx-auto w-full max-w-lg" />
      <div className="mx-auto w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="p-6 text-center">
          <h2 className="text-2xl font-semibold text-foreground">Your Wrapped is Ready!</h2>
          <p className="mt-2 text-muted-foreground">What would you like to do next?</p>
        </div>

        <div className="grid gap-4 border-t border-border p-6">
          {is_demo_mode && (
            <button
              onClick={reset}
              className="flex h-auto flex-col items-center gap-2 rounded-lg bg-primary px-4 py-6 text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              <Upload className="h-8 w-8" />
              <span className="text-lg font-medium">Upload Your Data</span>
              <span className="text-sm">Exit demo and upload your own TikTok data</span>
            </button>
          )}

          <button
            onClick={go_to_slideshow}
            className="flex h-auto flex-col items-center gap-2 rounded-lg border border-border bg-card px-4 py-6 text-foreground transition-colors hover:bg-muted/50"
          >
            <RotateCcw className="h-8 w-8" />
            <span className="text-lg font-medium">View Again</span>
            <span className="text-sm text-muted-foreground">Watch the slideshow one more time</span>
          </button>

          <button
            onClick={handle_download}
            disabled={is_downloading}
            className="flex h-auto flex-col items-center gap-2 rounded-lg border border-border bg-card px-4 py-6 text-foreground transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-8 w-8" />
            <span className="text-lg font-medium">
              {is_downloading ? `Downloading... ${Math.round(download_progress)}%` : "Download Images"}
            </span>
            <span className="text-sm text-muted-foreground">Save your wrapped slides as images</span>
          </button>

          <button
            onClick={go_to_dashboard}
            className={`flex h-auto flex-col items-center gap-2 rounded-lg px-4 py-6 transition-colors ${
              is_demo_mode
                ? "border border-border bg-card text-foreground hover:bg-muted/50"
                : "bg-primary text-primary-foreground hover:bg-primary-hover"
            }`}
          >
            <BarChart3 className="h-8 w-8" />
            <span className="text-lg font-medium">View Full Analytics</span>
            <span className={is_demo_mode ? "text-sm text-muted-foreground" : "text-sm"}>
              Explore detailed insights about your TikTok data
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
