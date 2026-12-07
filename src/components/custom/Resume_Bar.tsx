"use client";

import { Button } from "@/components/ui/button";
import { has_results, useData_store } from "@/stores/useData_store";

/** On the home page while an export is still loaded. */
export default function Resume_Bar() {
  const is_open = useData_store(has_results);
  const is_loading = useData_store((state) => state.is_loading);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const go_to_results = useData_store((state) => state.go_to_results);
  const reset = useData_store((state) => state.reset);

  if (!is_open || is_loading) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
      <p className="font-medium text-foreground">
        {is_demo_mode ? "The demo is still open." : "Your results are still open."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={go_to_results}
          className="h-11"
        >
          {is_demo_mode ? "Back to the demo" : "Back to your results"}
        </Button>
        <Button
          variant="outline"
          onClick={reset}
          className="h-11"
        >
          Close {is_demo_mode ? "it" : "them"}
        </Button>
      </div>
    </div>
  );
}
