"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { get_font_class } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import "./globals.css";

export default function Global_Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("TTWrapped error:", error);
  }, [error]);

  return (
    <html
      lang="en"
      className={cn(get_font_class("en"), "scheme-light")}
    >
      <body className="flex min-h-dvh flex-col font-sans">
        <main className="flex grow flex-col items-center justify-center px-4 py-16 text-center">
          <h1 className="mb-2 text-2xl font-bold text-balance text-foreground">Something went wrong</h1>
          <p className="mx-auto mb-8 max-w-[45ch] text-pretty text-muted-foreground">
            TTWrapped could not load. Your data never left your browser.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              size="lg"
              onClick={reset}
            >
              Try again
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handle_go_home}
            >
              Go to the home page
            </Button>
          </div>
        </main>
      </body>
    </html>
  );
}

// A full page load on purpose: the root layout failed, and a client-side navigation to the path already shown would
// leave this error boundary in place.
function handle_go_home() {
  window.location.assign(new URL("/", window.location.origin));
}
