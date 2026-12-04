"use client";

import React from "react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

export default function Data_Section_Card({
  title,
  description,
  icon,
  children,
  value,
  badge,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  value: string;
  badge?: string | number;
}) {
  return (
    <AccordionItem
      value={value}
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <AccordionTrigger className="flex w-full items-center justify-between rounded-xl p-4 text-left hover:bg-muted/50 hover:no-underline data-[state=open]:rounded-b-none sm:p-6">
        <div className="flex items-center gap-4">
          {icon && <div className="text-muted-foreground">{icon}</div>}
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-semibold text-foreground">{title}</h2>
              {badge !== undefined && <Badge variant="secondary">{badge}</Badge>}
            </div>
            {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
          </div>
        </div>
      </AccordionTrigger>

      <AccordionContent className="border-t border-border p-4 sm:p-6">{children}</AccordionContent>
    </AccordionItem>
  );
}
