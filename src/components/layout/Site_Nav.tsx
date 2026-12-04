"use client";

import Image from "next/image";
import Link from "next/link";
import { useData_store } from "@/stores/useData_store";

export default function Site_Nav() {
  const reset = useData_store((state) => state.reset);

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <div className="container mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link
          href="/"
          className="flex items-center gap-2"
          onClick={reset}
        >
          <Image
            src="/logo.svg"
            width={28}
            height={28}
            alt="TTWrapped logo"
          />
          <span className="text-lg font-semibold text-foreground/80">TTWrapped</span>
        </Link>
      </div>
    </nav>
  );
}
