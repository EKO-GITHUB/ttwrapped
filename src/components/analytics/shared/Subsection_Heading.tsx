import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { format_count } from "@/lib/format";
import { cn } from "@/lib/utils";

type Subsection_Heading_Props = {
  icon: LucideIcon;
  title: string;
  count?: number;
  id?: string;
};

/** The one heading style for a block inside a dashboard section: an h3 under the section card's h2. */
export default function Subsection_Heading({ icon: Icon, title, count, id }: Subsection_Heading_Props) {
  return (
    <h3
      id={id}
      className="flex items-center gap-2 text-base font-semibold text-foreground"
    >
      <Icon
        aria-hidden
        className="size-4 shrink-0 text-muted-foreground"
      />
      <span className="min-w-0">
        {title}
        {count !== undefined && (
          <span className="ml-1.5 text-sm font-normal text-muted-foreground tabular-nums">({format_count(count)})</span>
        )}
      </span>
    </h3>
  );
}

/**
 * A heading with its content, grouped tighter (12px) than the gap between blocks in a section body (32px). `action`
 * sits beside the heading from `sm` up (a search box).
 */
export function Subsection({
  icon,
  title,
  count,
  action,
  className,
  children,
}: Omit<Subsection_Heading_Props, "id"> & { action?: ReactNode; className?: string; children: ReactNode }) {
  const heading_id = useId();

  return (
    <section
      aria-labelledby={heading_id}
      className={cn("grid min-w-0 grid-cols-1 gap-3", className)}
    >
      {action ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Subsection_Heading
            id={heading_id}
            icon={icon}
            title={title}
            count={count}
          />
          {action}
        </div>
      ) : (
        <Subsection_Heading
          id={heading_id}
          icon={icon}
          title={title}
          count={count}
        />
      )}
      {children}
    </section>
  );
}

/** The section body: blocks 32px apart, so each heading sits closer to its own content than to the block above. */
export function Section_Body({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex w-full min-w-0 flex-col gap-8", className)}>{children}</div>;
}
