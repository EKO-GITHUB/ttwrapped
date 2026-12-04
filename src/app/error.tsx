"use client";

import { AlertCircle, RotateCcw, Upload } from "lucide-react";
import { useEffect } from "react";
import Footer from "@/components/layout/Footer";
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
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
          <AlertCircle className="h-8 w-8 text-red-600" />
        </div>
        <h1 className="mb-2 text-2xl font-bold text-gray-900">Something went wrong</h1>
        <p className="mb-8 text-gray-600">
          TTWrapped could not show this page. If it happened after loading your export, TikTok may have changed its
          format. Your data never left your browser.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handle_start_over}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-black px-6 py-3 font-medium text-white transition-colors hover:bg-black/80"
          >
            <Upload className="h-4 w-4" />
            Start over
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-6 py-3 font-medium text-gray-900 transition-colors hover:bg-gray-50"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
        </div>
      </div>
      <Footer />
    </main>
  );
}
