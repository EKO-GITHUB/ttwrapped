import React from "react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

type Icon_Section_Props = {
  icon: React.ReactNode;
  title: string;
  bg_color: string;
  icon_color: string;
  children: React.ReactNode;
  value: string;
};

export default function Icon_Section({ icon, title, bg_color, icon_color, children, value }: Icon_Section_Props) {
  return (
    <AccordionItem
      value={value}
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <AccordionTrigger className="rounded-xl p-4 hover:bg-muted/50 hover:no-underline data-[state=open]:rounded-b-none sm:p-6">
        <div className="flex items-center gap-4">
          <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg ${bg_color}`}>
            <div className={icon_color}>{icon}</div>
          </div>
          <h2 className="text-xl font-bold text-foreground">{title}</h2>
        </div>
      </AccordionTrigger>
      <AccordionContent className="border-t border-border p-4 sm:p-6">{children}</AccordionContent>
    </AccordionItem>
  );
}
