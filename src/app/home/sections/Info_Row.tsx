import type { ReactNode } from "react";

/**
 * One topic of a home page info card. On wide screens the title sits beside a 65ch text column that ends at the card's
 * right padding, so the card is filled without lines that are too long to read; below that it sits above the text.
 */
export default function Info_Row({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-12 gap-y-1 text-base/7 lg:grid-cols-[minmax(0,1fr)_65ch]">
      {title && <h3 className="font-semibold text-pretty text-foreground">{title}</h3>}
      <div className="max-w-prose min-w-0 space-y-4 text-pretty text-muted-foreground lg:col-start-2">{children}</div>
    </div>
  );
}
