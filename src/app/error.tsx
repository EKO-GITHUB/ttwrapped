"use client";

import { AlertCircle, RotateCcw, Upload } from "lucide-react";
import { useEffect } from "react";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { useData_store } from "@/stores/useData_store";

export default function Error_Page({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const reset_store = useData_store((state) => state.reset);

  useEffect(() => {
    console.error("TTWrapped error:", error);
  }, [error]);

  const handle_start_over = () => {
    reset_store();
    reset();
  };

  return (
    <main className="flex min-h-screen flex-col">
      <div className="container mx-auto flex max-w-lg grow flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          <AlertCircle className="h-8 w-8 text-destructive" />
        </div>
        <h1 className="mb-2 text-2xl font-bold text-foreground">Something went wrong</h1>
        <p className="mb-8 text-muted-foreground">
          TTWrapped could not show this page. If it happened after loading your export, TikTok may have changed its
          format. Your data never left your browser.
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
      <Footer />
    </main>
  );
}
