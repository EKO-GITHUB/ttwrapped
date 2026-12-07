"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n/texts";
import { cn } from "@/lib/utils";

/** Below a paged list: the visible range, an optional action (saving the list) and the page buttons. */
export default function List_Footer({
  total,
  page,
  page_size,
  on_page_change,
  summary,
  action,
  className,
}: {
  total: number;
  /** From 0. */
  page: number;
  page_size: number;
  on_page_change: (page: number) => void;
  /** Shown after the visible range, e.g. "(filtered from 200)". */
  summary?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const last_page = get_page_count(total, page_size) - 1;

  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", className)}>
      <p
        aria-live="polite"
        className="me-auto py-1.5 text-sm text-muted-foreground tabular-nums"
      >
        <span className="whitespace-nowrap">{get_range_text(total, page, page_size)}</span>
        {summary && <span className="whitespace-nowrap"> {summary}</span>}
      </p>

      {total > 0 && action}

      {last_page > 0 && (
        <div className="flex items-center gap-1">
          <Page_Button
            label={t("shared.page_first")}
            icon={ChevronsLeft}
            disabled={page === 0}
            on_click={() => on_page_change(0)}
            className="hidden sm:inline-flex"
          />
          <Page_Button
            label={t("shared.page_previous")}
            icon={ChevronLeft}
            disabled={page === 0}
            on_click={() => on_page_change(page - 1)}
          />
          <Page_Button
            label={t("shared.page_next")}
            icon={ChevronRight}
            disabled={page >= last_page}
            on_click={() => on_page_change(page + 1)}
          />
          <Page_Button
            label={t("shared.page_last")}
            icon={ChevronsRight}
            disabled={page >= last_page}
            on_click={() => on_page_change(last_page)}
            className="hidden sm:inline-flex"
          />
        </div>
      )}
    </div>
  );
}

export function get_page_count(total: number, page_size: number) {
  return Math.max(1, Math.ceil(total / page_size));
}

function Page_Button({
  label,
  icon: Icon,
  disabled,
  on_click,
  className,
}: {
  label: string;
  icon: LucideIcon;
  disabled: boolean;
  on_click: () => void;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={on_click}
      disabled={disabled}
      aria-label={label}
      className={cn("pointer-coarse:size-11", className)}
    >
      <Icon className="size-5 rtl:-scale-x-100" />
    </Button>
  );
}

function get_range_text(total: number, page: number, page_size: number) {
  if (total === 0) return t("shared.list_range_empty");
  return t("shared.list_range", {
    first: page * page_size + 1,
    last: Math.min(total, (page + 1) * page_size),
    total,
  });
}
