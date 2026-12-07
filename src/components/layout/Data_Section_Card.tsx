"use client";

import { AlertTriangle } from "lucide-react";
import React from "react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { t } from "@/i18n/texts";
import { format_count } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * A collapsible section card, used for the dashboard sections and the home page info sections. The title is the
 * section's h2; `badge` is the number of records the section lists (a number, or a phrase such as "2,997 messages"),
 * and `has_error` marks a section of the export that could not be read. `id` makes the card a link target. The server
 * renders the home page's cards, so only those with results may use `t`, through `badge` and `has_error`.
 */
export default function Data_Section_Card({
  title,
  description,
  icon,
  children,
  value,
  id,
  badge,
  has_error = false,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  value: string;
  id?: string;
  badge?: number | string;
  has_error?: boolean;
}) {
  const shown_description = has_error ? t("shared.section_error_description") : description;

  return (
    <AccordionItem
      value={value}
      id={id}
      className={cn("overflow-hidden rounded-xl border border-border bg-card last:border-b", id && "scroll-mt-4")}
    >
      <AccordionTrigger
        heading_level={2}
        className="rounded-xl p-4 hover:bg-muted/50 hover:no-underline data-[state=open]:rounded-b-none sm:p-6"
      >
        <span className="flex min-w-0 items-center gap-4">
          {icon && (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground sm:size-12">
              {icon}
            </span>
          )}
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-xl font-semibold text-foreground">{title}</span>
              {has_error ? (
                <Badge variant="destructive">
                  <AlertTriangle />
                  {t("shared.section_error_badge")}
                </Badge>
              ) : (
                badge !== undefined && (
                  <Badge
                    variant="secondary"
                    shape="count"
                    className="shrink whitespace-normal"
                  >
                    {typeof badge === "number" ? format_count(badge) : badge}
                  </Badge>
                )
              )}
            </span>
            {shown_description && (
              <span className="mt-1 block text-sm font-normal text-muted-foreground">{shown_description}</span>
            )}
          </span>
        </span>
      </AccordionTrigger>

      <AccordionContent className="border-t border-border p-4 sm:p-6">{children}</AccordionContent>
    </AccordionItem>
  );
}
