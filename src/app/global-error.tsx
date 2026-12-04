"use client";

import { useEffect } from "react";
import "./globals.css";

export default function Global_Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("TTWrapped error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
          <h1 className="mb-2 text-2xl font-bold text-gray-900">Something went wrong</h1>
          <p className="mb-8 max-w-md text-gray-600">TTWrapped could not load. Your data never left your browser.</p>
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-black px-6 py-3 font-medium text-white transition-colors hover:bg-black/80"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
