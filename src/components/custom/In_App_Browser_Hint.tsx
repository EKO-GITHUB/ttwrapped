"use client";

import { Check, Copy } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { is_in_app_browser } from "@/lib/is_in_app_browser";
import { SITE_URL } from "@/lib/page_metadata";
import { cn } from "@/lib/utils";

const COPY_MESSAGES = {
  copied: "Copied. Paste it into Safari or Chrome.",
  failed: "This browser doesn't allow copying. Type ttwrapped.com into Safari or Chrome.",
};

export function In_App_Browser_Hint({ className }: { className?: string }) {
  const is_in_app = useSyncExternalStore(
    () => () => undefined,
    is_in_app_browser,
    () => false,
  );
  const [copy_result, set_copy_result] = useState<"copied" | "failed" | null>(null);
  if (!is_in_app) return null;

  const handle_copy = async () => {
    try {
      await navigator.clipboard.writeText(SITE_URL);
      set_copy_result("copied");
    } catch {
      set_copy_result("failed");
    }
  };

  return (
    <div
      className={cn(
        "grid justify-items-start gap-2 rounded-lg bg-warning-subtle p-3 text-sm text-warning-subtle-foreground",
        className,
      )}
    >
      <p>
        You&apos;re in an app&apos;s built-in browser, where choosing files and saving pictures may not work. Open
        ttwrapped.com in Safari or Chrome instead.
      </p>
      <Button
        variant="outline"
        onClick={() => void handle_copy()}
        className="h-11 text-foreground"
      >
        {copy_result === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
        Copy the address
      </Button>
      <p role="status">{copy_result && COPY_MESSAGES[copy_result]}</p>
    </div>
  );
}
