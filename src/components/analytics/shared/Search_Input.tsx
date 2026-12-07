"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function Search_Input({
  query,
  on_query_change,
  label,
  placeholder = "Search...",
  className,
}: {
  query: string;
  on_query_change: (query: string) => void;
  /** Accessible name; the placeholder says what to type. */
  label: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        value={query}
        onChange={(event) => on_query_change(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        className="pl-9"
      />
    </div>
  );
}
