"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import "./globals.css";

export default function Global_Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("TTWrapped error:", error);
  }, [error]);

  return (
    <html
      lang="en"
      className="scheme-light"
    >
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
          <h1 className="mb-2 text-2xl font-bold text-foreground">Something went wrong</h1>
          <p className="mb-8 max-w-md text-muted-foreground">
            TTWrapped could not load. Your data never left your browser.
          </p>
          <Button
            type="button"
            size="lg"
            onClick={reset}
          >
            Try again
          </Button>
        </main>
      </body>
    </html>
  );
}
