import type { ReactNode } from "react";

/** One topic of a home page info card: its text, below a title unless it introduces the card. */
export default function Info_Topic({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="space-y-1 text-base/7">
      {title && <h3 className="font-semibold text-foreground">{title}</h3>}
      <div className="space-y-4 text-pretty text-muted-foreground">{children}</div>
    </div>
  );
}
