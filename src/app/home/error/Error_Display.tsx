"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useData_store } from "@/stores/useData_store";

export default function Error_Display() {
  const error = useData_store((state) => state.error);
  const set_error = useData_store((state) => state.set_error);

  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive-subtle p-8 text-destructive-subtle-foreground">
      <div className="flex flex-col items-center text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          <AlertCircle className="h-8 w-8 text-destructive" />
        </div>

        <h2 className="mb-2 text-2xl font-bold">Oops! Something went wrong</h2>

        <p className="mb-6 max-w-md">{error}</p>

        <Button
          size="lg"
          onClick={() => set_error(null)}
        >
          <RefreshCw />
          Try Again
        </Button>
      </div>
    </div>
  );
}
