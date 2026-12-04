"use client";

import { AlertCircle, FileUp, Sparkles } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useData_store } from "@/stores/useData_store";

export default function Error_Display() {
  const error = useData_store((state) => state.error);
  const handle_file_load = useData_store((state) => state.handle_file_load);
  const load_demo_data = useData_store((state) => state.load_demo_data);
  const heading_ref = useRef<HTMLHeadingElement>(null);
  const input_ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    heading_ref.current?.focus();
  }, []);

  const handle_choose_file = () => {
    input_ref.current?.click();
  };

  const handle_input_change = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handle_file_load(file);
    }
  };

  return (
    <div
      role="alert"
      className="rounded-xl border border-destructive/30 bg-destructive-subtle p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        <AlertCircle
          aria-hidden
          className="size-6 shrink-0 text-destructive"
        />

        <div className="grid min-w-0 gap-4">
          <div className="grid gap-1">
            <h2
              ref={heading_ref}
              tabIndex={-1}
              className="text-xl font-semibold text-balance text-foreground"
            >
              We couldn&apos;t read that file
            </h2>
            <p className="max-w-prose text-base text-pretty text-foreground">
              Upload the .json or .zip file from TikTok&apos;s &ldquo;Download your data&rdquo; page. TikTok&apos;s TXT
              format isn&apos;t supported, so request your data in JSON format.
            </p>
          </div>

          {error && (
            <details className="text-sm">
              <summary className="w-fit cursor-pointer rounded-sm font-medium text-foreground pointer-coarse:py-2.5">
                Technical details
              </summary>
              <p className="mt-2 font-mono break-words text-muted-foreground">{error}</p>
            </details>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={handle_choose_file}
              className="pointer-coarse:h-11"
            >
              <FileUp aria-hidden />
              Choose another file
            </Button>
            <Button
              variant="outline"
              onClick={load_demo_data}
              className="pointer-coarse:h-11"
            >
              <Sparkles aria-hidden />
              Try the demo
            </Button>
            <Link
              href="/usage#troubleshooting"
              className="inline-flex min-h-9 items-center rounded-sm text-sm font-medium text-primary underline underline-offset-4 pointer-coarse:min-h-11"
            >
              Troubleshooting tips
            </Link>
          </div>

          <input
            ref={input_ref}
            type="file"
            accept=".json,.zip"
            onChange={handle_input_change}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
