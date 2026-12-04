"use client";

import { BarChart3, Download, RotateCcw, Upload } from "lucide-react";
import { useState } from "react";
import Schema_Drift_Notice from "@/components/custom/Schema_Drift_Notice";
import { export_slide_as_image } from "@/components/slideshow/export_slide_as_image";
import { Button } from "@/components/ui/button";
import { useData_store } from "@/stores/useData_store";

const choice_class = "h-auto flex-col gap-2 px-4 py-6 whitespace-normal has-[>svg]:px-4";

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
        <div className="grid gap-4 p-6">
          {is_demo_mode && (
            <Button
              type="button"
              onClick={reset}
              className={choice_class}
            >
              <Upload className="size-8" />
              <span className="text-lg font-medium">Upload Your Data</span>
              <span className="text-sm font-normal">Exit demo and upload your own TikTok data</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={go_to_slideshow}
            className={choice_class}
          >
            <RotateCcw className="size-8" />
            <span className="text-lg font-medium">View Again</span>
            <span className="text-sm font-normal text-muted-foreground">Watch the slideshow one more time</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handle_download}
            disabled={is_downloading}
            className={choice_class}
          >
            <Download className="size-8" />
            <span className="text-lg font-medium">
              {is_downloading ? `Downloading... ${Math.round(download_progress)}%` : "Download Images"}
            </span>
            <span className="text-sm font-normal text-muted-foreground">Save your wrapped slides as images</span>
          </Button>

          <Button
            type="button"
            variant={is_demo_mode ? "outline" : "default"}
            onClick={go_to_dashboard}
            className={choice_class}
          >
            <BarChart3 className="size-8" />
            <span className="text-lg font-medium">View Full Analytics</span>
            <span className={is_demo_mode ? "text-sm font-normal text-muted-foreground" : "text-sm font-normal"}>
              Explore detailed insights about your TikTok data
            </span>
          </Button>
        </div>
      </div>
    </>
  );
}
