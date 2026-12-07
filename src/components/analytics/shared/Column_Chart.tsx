"use client";

import { BarChart3, type LucideIcon, Table2 } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, type ReactNode, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { is_rtl, t } from "@/i18n/texts";
import { get_axis_ticks } from "@/lib/dashboard/axis_ticks";
import { format_count } from "@/lib/format";
import { cn } from "@/lib/utils";

export type Chart_Column = {
  id: string;
  value: number;
  /** What the column stands for, in full ("September 2026"). */
  name: string;
  /** Its values in words ("2,800 videos, 93 a day"). */
  detail: string;
  /** Short label under the axis; leave it out where labels would touch. */
  tick?: string;
  /** Second line of the label: the year, or the label itself where every other one is a line lower to have room. */
  tick_note?: string;
  /** Drawn lighter, for a value that rests on little data. `light_note` explains it. */
  is_light?: boolean;
};

/**
 * A column chart with one series. The line above the columns gives the values of the one that is hovered, tapped or
 * focused, at first the highest, so nothing depends on a tooltip. The columns are one tab stop with arrow keys, and a
 * button swaps the chart for a table with the same numbers.
 */
export default function Column_Chart({
  title,
  icon: Icon,
  axis_label,
  columns,
  light_note,
  table,
}: {
  title: string;
  /** For a chart among other blocks of a section, whose headings have one. */
  icon?: LucideIcon;
  /** What the height of a column is ("Videos a day"). */
  axis_label: string;
  columns: Chart_Column[];
  light_note?: string;
  table: ReactNode;
}) {
  const heading_id = useId();
  const plot_ref = useRef<HTMLDivElement>(null);
  const [is_table, set_is_table] = useState(false);
  const [hovered, set_hovered] = useState<number | null>(null);
  const [selected, set_selected] = useState<number | null>(null);

  const highest = find_highest(columns);
  const chosen = selected !== null && selected < columns.length ? selected : highest;
  const active = hovered ?? chosen;
  const active_column = columns[active];
  const ticks = get_axis_ticks(Math.max(0, ...columns.map((column) => column.value)));
  const axis_end = ticks.at(-1) ?? 1;
  const Toggle_Icon = is_table ? BarChart3 : Table2;

  const handle_pointer_move = (event: PointerEvent<HTMLDivElement>) => {
    const { left, right, width } = event.currentTarget.getBoundingClientRect();
    const distance = is_rtl() ? right - event.clientX : event.clientX - left;
    const index = Math.floor((distance / width) * columns.length);
    set_hovered(Math.min(columns.length - 1, Math.max(0, index)));
  };

  const handle_key_down = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = get_next_index(event.key, chosen, columns.length);
    if (next === null) return;
    event.preventDefault();
    plot_ref.current?.querySelectorAll("button")[next]?.focus();
  };

  return (
    <section
      aria-labelledby={heading_id}
      className="grid min-w-0 grid-cols-1 content-start gap-2"
    >
      <div className="flex items-center justify-between gap-3">
        <h3
          id={heading_id}
          className="flex items-center gap-2 text-base font-semibold text-foreground"
        >
          {Icon && (
            <Icon
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
          )}
          {title}
        </h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => set_is_table(!is_table)}
          aria-label={t(is_table ? "shared.chart_show_chart_label" : "shared.chart_show_table_label", { title })}
          className="-me-2 text-muted-foreground pointer-coarse:h-11"
        >
          <Toggle_Icon aria-hidden />
          {t(is_table ? "shared.chart_show_chart" : "shared.chart_show_table")}
        </Button>
      </div>

      {is_table ? (
        table
      ) : (
        <div className="grid gap-3">
          {active_column && (
            <p className="min-h-10 text-sm text-muted-foreground tabular-nums">
              <span className="block font-medium text-foreground">{active_column.name}</span>
              {active_column.detail}
            </p>
          )}

          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1.5">
            <p className="col-span-2 mb-1.5 text-xs text-muted-foreground">{axis_label}</p>
            <div
              aria-hidden
              className="flex h-32 flex-col-reverse justify-between text-end text-xs leading-none text-muted-foreground tabular-nums"
            >
              {ticks.map((tick) => (
                <span
                  key={tick}
                  className="-my-1.5"
                >
                  {format_count(tick)}
                </span>
              ))}
            </div>

            <div className="relative h-32">
              <div
                aria-hidden
                className="absolute inset-0 flex flex-col-reverse justify-between"
              >
                {ticks.map((tick) => (
                  <span
                    key={tick}
                    className="-my-px border-t border-border"
                  />
                ))}
              </div>
              <div
                ref={plot_ref}
                role="group"
                aria-labelledby={heading_id}
                onPointerMove={handle_pointer_move}
                onPointerLeave={() => set_hovered(null)}
                onKeyDown={handle_key_down}
                className="absolute inset-0 flex touch-pan-y"
              >
                {columns.map((column, index) => (
                  <button
                    key={column.id}
                    type="button"
                    tabIndex={index === chosen ? 0 : -1}
                    onClick={() => set_selected(index)}
                    onFocus={() => set_selected(index)}
                    aria-label={t("shared.chart_column_label", { name: column.name, detail: column.detail })}
                    className="flex min-w-0 flex-1 items-end justify-center px-px focus-visible:outline-offset-0"
                  >
                    <span
                      className={cn(
                        "block w-full max-w-8 rounded-t-sm",
                        column.value > 0 && "min-h-0.5",
                        column.is_light ? "border border-b-0 border-heat-2 bg-info-subtle" : "bg-heat-2",
                        index === active && (column.is_light ? "border-heat-4 bg-heat-1" : "bg-heat-4"),
                      )}
                      style={{ height: `${(column.value / axis_end) * 100}%` }}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div
              aria-hidden
              className="col-start-2 flex text-center text-xs leading-tight text-muted-foreground tabular-nums"
            >
              {columns.map((column) => (
                <span
                  key={column.id}
                  className="flex min-w-0 flex-1 flex-col items-center"
                >
                  <span className={cn("min-h-lh", columns.length > 7 && "whitespace-nowrap")}>{column.tick}</span>
                  <span className="whitespace-nowrap">{column.tick_note}</span>
                </span>
              ))}
            </div>
          </div>

          {light_note && <p className="text-xs text-muted-foreground">{light_note}</p>}
        </div>
      )}
    </section>
  );
}

/** A column that rests on little data only counts when all of them do. */
function find_highest(columns: Chart_Column[]) {
  const has_solid = columns.some((column) => !column.is_light);
  const values = columns.map((column) => (has_solid && column.is_light ? -1 : column.value));
  return values.indexOf(Math.max(...values));
}

function get_next_index(key: string, index: number, count: number) {
  if (key === (is_rtl() ? "ArrowLeft" : "ArrowRight")) return Math.min(count - 1, index + 1);
  if (key === (is_rtl() ? "ArrowRight" : "ArrowLeft")) return Math.max(0, index - 1);
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}
