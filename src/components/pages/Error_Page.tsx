"use client";

import { AlertCircle, RotateCcw, Upload } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useTexts } from "@/i18n/Texts_Provider";
import { is_connection_error } from "@/stores/load_error";
import { useData_store } from "@/stores/useData_store";

export default function Error_Page({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useTexts();
  const reset_store = useData_store((state) => state.reset);
  const is_offline = is_connection_error(error);
  const try_again = t("page.crash_try_again");

  useEffect(() => {
    console.error("TTWrapped error:", error);
  }, [error]);

  const handle_start_over = () => {
    reset_store();
    reset();
  };

  return (
    <main className="flex grow flex-col">
      <div className="mx-auto flex w-full max-w-lg grow flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          <AlertCircle className="h-8 w-8 text-destructive" />
        </div>
        <h1 className="mb-2 text-2xl font-bold text-balance text-foreground">
          {is_offline ? t("page.error_connection") : t("page.crash_title")}
        </h1>
        <p className="mx-auto mb-8 max-w-[45ch] text-pretty text-muted-foreground">
          {is_offline ? t("page.crash_connection_text", { try_again }) : t("page.crash_text", { try_again })}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            size="lg"
            onClick={handle_start_over}
          >
            <Upload />
            {t("page.crash_start_over")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={reset}
          >
            <RotateCcw />
            {try_again}
          </Button>
        </div>
      </div>
    </main>
  );
}
