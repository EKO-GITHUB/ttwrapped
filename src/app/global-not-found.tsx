import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { get_font_class } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import "./globals.css";

export const metadata: Metadata = {
  title: "Page not found - TTWrapped",
};

/** In English, because an address that doesn't exist has no language. */
export default function Global_Not_Found() {
  return (
    <html
      lang="en"
      className={cn(get_font_class("en"), "scheme-light")}
    >
      <body className="flex min-h-dvh flex-col font-sans">
        <main className="mx-auto flex w-full max-w-lg grow flex-col items-center justify-center px-4 py-16 text-center">
          <p className="mb-2 text-sm font-medium text-muted-foreground">404</p>
          <h1 className="mb-2 text-2xl font-bold text-balance text-foreground">Page not found</h1>
          <p className="mx-auto mb-8 max-w-[45ch] text-pretty text-muted-foreground">
            This page doesn&apos;t exist. Your Wrapped starts on the home page.
          </p>
          <Button
            asChild
            size="lg"
          >
            <Link href="/">Go to the home page</Link>
          </Button>
        </main>
      </body>
    </html>
  );
}
