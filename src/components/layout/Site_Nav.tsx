"use client";

import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { cn, page_container } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";

export default function Site_Nav() {
  const go_home = useData_store((state) => state.go_home);
  const is_demo_mode = useData_store((state) => state.is_demo_mode && state.view_state !== "upload");

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <div className={cn(page_container, "flex h-14 items-center gap-3")}>
        <Link
          href="/"
          className="flex items-center gap-2"
          onClick={go_home}
        >
          <Image
            src="/logo.svg"
            width={28}
            height={28}
            alt="TTWrapped logo"
          />
          <span className="text-lg font-semibold text-foreground/80">TTWrapped</span>
        </Link>
        {is_demo_mode && <Badge variant="outline">Demo</Badge>}
      </div>
    </nav>
  );
}
