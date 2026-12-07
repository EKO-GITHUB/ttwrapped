import { CalendarRange, type LucideIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import Text_Button from "@/components/analytics/shared/Text_Button";
import { t_rich } from "@/i18n/texts";
import { format_count } from "@/lib/format";
import { cn } from "@/lib/utils";

type Stat_Tile_Props = {
  label: string;
  value: number | string;
  /** Context under the value: a comparison, period or count ("46 a month on average"). */
  detail?: string;
  icon?: LucideIcon;
  /** "lg" for the headline tiles that lead a section. Dates of digits only ("2026/12/07") can't wrap and must fit. */
  size?: "default" | "lg";
  /** "name" for text values (a shop or user name): wraps to two lines instead of overflowing. */
  kind?: "number" | "name";
  /** A link-like button under the detail that leads to what the number counts. */
  action?: { label: string; on_click: () => void };
};

/** A duration too long for its tile would break inside a word. The spaces in "43\u00a0353" stay. */
const BREAKABLE_SPACE = /\u00a0(?!\d{3}(?!\d))/g;

export type Stat_List_Item = { label: string; value: number | string; detail?: string };

/**
 * One flat grid of stat tiles on a quiet surface (a `dl`, two columns on phones, four from `sm`). `period` states the
 * time span the numbers cover, once, above the grid.
 */
export default function Stat_Grid({
  children,
  period,
  className,
}: {
  children: ReactNode;
  period?: string;
  className?: string;
}) {
  const grid = (
    <dl
      className={cn("grid grid-cols-2 gap-x-3 gap-y-5 rounded-lg bg-muted/40 p-4 sm:grid-cols-4 md:gap-x-6", className)}
    >
      {children}
    </dl>
  );

  if (!period) return grid;

  return (
    <div className="grid gap-2">
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <CalendarRange
          aria-hidden
          className="size-4 shrink-0"
        />
        <span>
          {t_rich("shared.stat_period", { label: (children) => <span className="sr-only">{children}</span>, period })}
        </span>
      </p>
      {grid}
    </div>
  );
}

export function Stat_Tile({
  label,
  value,
  detail,
  icon: Icon,
  size = "default",
  kind = "number",
  action,
}: Stat_Tile_Props) {
  const shown_value = typeof value === "number" ? format_count(value) : value;

  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {Icon && (
          <Icon
            aria-hidden
            className="size-4 shrink-0"
          />
        )}
        <span className="min-w-0">{label}</span>
      </dt>
      {kind === "name" ? (
        <dd
          title={shown_value}
          dir="auto"
          className="line-clamp-2 w-fit max-w-full text-start text-base font-semibold break-words text-foreground"
        >
          {shown_value}
        </dd>
      ) : (
        <dd
          className={cn(
            "font-semibold text-balance wrap-anywhere text-foreground tabular-nums",
            size === "lg" ? "text-xl sm:text-lg md:text-xl lg:text-2xl" : "text-lg",
          )}
        >
          <bdi>{shown_value.replace(BREAKABLE_SPACE, " ")}</bdi>
        </dd>
      )}
      {detail && <dd className="text-xs text-muted-foreground">{detail}</dd>}
      {action && (
        <dd>
          <Text_Button onClick={action.on_click}>{action.label}</Text_Button>
        </dd>
      )}
    </div>
  );
}

/** The secondary numbers of a section, as compact label and value pairs below its headline tiles. */
export function Stat_List({ items }: { items: Stat_List_Item[] }) {
  if (items.length === 0) return null;

  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm md:grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)]">
      {items.map((item, index) => (
        <Fragment key={index}>
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="min-w-0 font-medium wrap-anywhere text-foreground tabular-nums">
            <bdi>{typeof item.value === "number" ? format_count(item.value) : item.value}</bdi>
            {item.detail && <span className="font-normal text-muted-foreground"> · {item.detail}</span>}
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}
