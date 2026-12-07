"use client";

import { AlertCircle, RotateCcw, Upload } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { is_connection_error } from "@/stores/load_error";
import { useData_store } from "@/stores/useData_store";

export default function Error_Page({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const reset_store = useData_store((state) => state.reset);
  const is_offline = is_connection_error(error);

  useEffect(() => {
    console.error("TTWrapped error:", error);
  }, [error]);

  const handle_start_over = () => {
    reset_store();
    reset();
  };

  return (
    <main className="flex grow flex-col">
      <div className="mx-auto flex w-full max-w-lg grow flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          <AlertCircle className="h-8 w-8 text-destructive" />
        </div>
        <h1 className="mb-2 text-2xl font-bold text-balance text-foreground">
          {is_offline ? "The connection failed" : "Something went wrong"}
        </h1>
        <p className="mx-auto mb-8 max-w-[45ch] text-pretty text-muted-foreground">
          {is_offline
            ? "A part of TTWrapped couldn't be loaded. There is nothing wrong with your file. Check your connection, then choose “Try again”."
            : "TTWrapped made a mistake while showing this page. Your data never left your browser. Choose “Try again” first; if that doesn't help, start over."}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            size="lg"
            onClick={handle_start_over}
          >
            <Upload />
            Start over
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={reset}
          >
            <RotateCcw />
            Try again
          </Button>
        </div>
      </div>
    </main>
  );
}
