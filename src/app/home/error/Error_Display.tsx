"use client";

import { AlertCircle, FileUp, Sparkles } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useTexts } from "@/i18n/Texts_Provider";
import { localize_path } from "@/i18n/languages";
import { list_input_files } from "@/lib/chosen_files";
import type { Load_Error } from "@/stores/load_error";
import { useData_store } from "@/stores/useData_store";

export default function Error_Display({ error }: { error: Load_Error }) {
  const { language, t } = useTexts();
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
    void handle_file_load(list_input_files(e.target));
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
              {error.title}
            </h2>
            <p className="max-w-prose text-base text-pretty text-foreground">{error.advice}</p>
          </div>

          {error.details && (
            <details className="text-sm">
              <summary className="w-fit cursor-pointer rounded-sm font-medium text-foreground pointer-coarse:py-2.5">
                {t("page.error_details")}
              </summary>
              <p
                dir="auto"
                className="mt-2 font-mono break-words text-muted-foreground"
              >
                {error.details}
              </p>
            </details>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={handle_choose_file}
              className="pointer-coarse:h-11"
            >
              <FileUp aria-hidden />
              {t("page.choose_file")}
            </Button>
            <Button
              variant="outline"
              onClick={load_demo_data}
              className="pointer-coarse:h-11"
            >
              <Sparkles aria-hidden />
              {t("page.error_try_demo")}
            </Button>
            <Link
              href={localize_path(language, "/usage#troubleshooting")}
              className="inline-flex min-h-9 items-center rounded-sm text-sm font-medium text-primary underline underline-offset-4 pointer-coarse:min-h-11"
            >
              {t("page.error_tips")}
            </Link>
          </div>

          <input
            ref={input_ref}
            type="file"
            accept=".zip,.json,.txt"
            multiple
            onChange={handle_input_change}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
