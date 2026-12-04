import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found - TTWrapped",
};

export default function Not_Found() {
  return (
    <main className="flex min-h-screen flex-col">
      <div className="container mx-auto flex max-w-lg grow flex-col items-center justify-center px-4 py-16 text-center">
        <p className="mb-2 text-sm font-medium text-muted-foreground">404</p>
        <h1 className="mb-2 text-2xl font-bold text-foreground">Page not found</h1>
        <p className="mb-8 text-muted-foreground">
          This page doesn&apos;t exist. Your Wrapped starts on the home page.
        </p>
        <Button
          asChild
          size="lg"
        >
          <Link href="/">Go to the home page</Link>
        </Button>
      </div>
      <Footer />
    </main>
  );
}
