"use client";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  type LucideIcon,
} from "lucide-react";
import { Fragment, type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { useScroll_Edges } from "@/hooks/useScroll_Edges";
import { format_count } from "@/lib/format";
import { cn } from "@/lib/utils";

export type Sort_Direction = "asc" | "desc";

export type Data_Table_Sort = { id: string; direction: Sort_Direction };

export type Data_Table_Column<Row> = {
  id: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  /** Makes the column sortable: the value rows are ordered by (a timestamp for dates). */
  sort_value?: (row: Row) => string | number;
  /** The text a table search matches for this column. */
  search_value?: (row: Row) => string;
  /** "end" right-aligns the header and cells, for numbers. */
  align?: "start" | "end";
  /** Shrinks the column to its content and never wraps it (short codes, badges, counts, links). */
  fit?: boolean;
  class_name?: string;
};

export type Data_Table_Row_Details<Row> = {
  has_details: (row: Row) => boolean;
  /** Names the row for screen readers on its toggle button ("Show comments for the stream on May 3"). */
  label: (row: Row) => string;
  render: (row: Row) => ReactNode;
};

export default function Data_Table<Row>({
  columns,
  rows,
  caption,
  initial_sort,
  page_size = 25,
  cell_class_name = "",
  summary,
  row_details,
  sticky_first_column = false,
}: {
  columns: Data_Table_Column<Row>[];
  rows: Row[];
  /** Accessible name of the table (visually hidden). */
  caption: string;
  initial_sort?: Data_Table_Sort;
  page_size?: number;
  cell_class_name?: string;
  /** Shown after the visible range, e.g. "(filtered from 200)". */
  summary?: ReactNode;
  /** Rows that open into a full-width details row, toggled by a leading button column. */
  row_details?: Data_Table_Row_Details<Row>;
  /** Keeps the first column in view while a wide table scrolls sideways. */
  sticky_first_column?: boolean;
}) {
  const id_prefix = useId();
  const [sort, set_sort] = useState<Data_Table_Sort | null>(initial_sort ?? null);
  const [page_index, set_page_index] = useState(0);
  const [expanded_rows, set_expanded_rows] = useState<ReadonlySet<Row>>(new Set());
  const { ref: scroller_ref, can_scroll_start, can_scroll_end } = useScroll_Edges();

  const sorted_rows = sort_rows(rows, columns, sort);
  const total = sorted_rows.length;
  const page_count = Math.max(1, Math.ceil(total / page_size));
  const current_page = Math.min(page_index, page_count - 1);
  const page_rows = sorted_rows.slice(current_page * page_size, (current_page + 1) * page_size);
  const column_count = columns.length + (row_details ? 1 : 0);
  const is_scrollable = can_scroll_start || can_scroll_end;
  const sticky_index = sticky_first_column && !row_details ? 0 : -1;
  const range_text = get_range_text(total, current_page, page_size);

  const handle_sort = (id: string) => {
    set_sort((previous) =>
      previous?.id === id ? { id, direction: previous.direction === "asc" ? "desc" : "asc" } : { id, direction: "asc" },
    );
    set_page_index(0);
  };

  const handle_toggle_row = (row: Row) => {
    set_expanded_rows((previous) => {
      const next = new Set(previous);
      if (next.has(row)) next.delete(row);
      else next.add(row);
      return next;
    });
  };

  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border">
      <div className="relative">
        <div
          ref={scroller_ref}
          className="max-w-full overflow-x-auto focus-visible:-outline-offset-2"
          {...(is_scrollable && { tabIndex: 0, role: "region", "aria-label": caption })}
        >
          <table className="w-full min-w-full">
            <caption className="sr-only">{caption}</caption>
            <thead className="bg-muted">
              <tr>
                {row_details && (
                  <th
                    scope="col"
                    className="w-px px-3 py-3"
                  >
                    <span className="sr-only">Details</span>
                  </th>
                )}
                {columns.map((column, index) => {
                  const direction = sort?.id === column.id ? sort.direction : null;
                  return (
                    <th
                      key={column.id}
                      scope="col"
                      aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : undefined}
                      className={cn(
                        "px-3 py-3 text-xs font-semibold tracking-wider text-foreground/80 uppercase sm:px-4",
                        column.align === "end" ? "text-right" : "text-left",
                        column.fit && "w-px whitespace-nowrap",
                        index === sticky_index && sticky_cell_class(can_scroll_start, "bg-muted"),
                      )}
                    >
                      {column.sort_value ? (
                        <button
                          type="button"
                          onClick={() => handle_sort(column.id)}
                          className="inline-flex items-center gap-1 rounded-sm tracking-wider uppercase hover:text-foreground"
                        >
                          {column.header}
                          <Sort_Icon direction={direction} />
                        </button>
                      ) : (
                        column.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {page_rows.length === 0 && (
                <tr>
                  <td
                    colSpan={column_count}
                    className="px-4 py-8 text-center text-sm text-muted-foreground"
                  >
                    No results
                  </td>
                </tr>
              )}
              {page_rows.map(({ row, index }) => {
                const can_expand = row_details?.has_details(row) ?? false;
                const is_expanded = can_expand && expanded_rows.has(row);
                const details_id = `${id_prefix}-details-${index}`;
                return (
                  <Fragment key={index}>
                    <tr className="group transition-colors hover:bg-muted">
                      {row_details && (
                        <td className="px-3 py-2 align-top">
                          {can_expand && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handle_toggle_row(row)}
                              aria-expanded={is_expanded}
                              aria-controls={is_expanded ? details_id : undefined}
                              aria-label={row_details.label(row)}
                              className="pointer-coarse:size-11"
                            >
                              {is_expanded ? (
                                <ChevronDown className="text-muted-foreground" />
                              ) : (
                                <ChevronRight className="text-muted-foreground" />
                              )}
                            </Button>
                          )}
                        </td>
                      )}
                      {columns.map((column, column_index) => (
                        <td
                          key={column.id}
                          className={cn(
                            "px-3 py-3 align-top sm:px-4",
                            cell_class_name,
                            column.align === "end" && "text-right tabular-nums",
                            column.fit && "w-px whitespace-nowrap",
                            column_index === sticky_index &&
                              sticky_cell_class(can_scroll_start, "bg-card group-hover:bg-muted"),
                            column.class_name,
                          )}
                        >
                          {column.cell(row)}
                        </td>
                      ))}
                    </tr>
                    {is_expanded && row_details && (
                      <tr id={details_id}>
                        <td
                          colSpan={column_count}
                          className="bg-muted/50 px-4 py-4"
                        >
                          {row_details.render(row)}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        {can_scroll_end && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-card"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border bg-muted/50 px-4 py-2">
        <p
          aria-live="polite"
          className="py-1.5 text-sm text-muted-foreground tabular-nums"
        >
          <span className="whitespace-nowrap">{range_text}</span>
          {summary && <span className="whitespace-nowrap"> {summary}</span>}
        </p>

        {page_count > 1 && (
          <div className="flex items-center gap-1">
            <Page_Button
              label="First page"
              icon={ChevronsLeft}
              disabled={current_page === 0}
              on_click={() => set_page_index(0)}
              className="hidden sm:inline-flex"
            />
            <Page_Button
              label="Previous page"
              icon={ChevronLeft}
              disabled={current_page === 0}
              on_click={() => set_page_index(current_page - 1)}
            />
            <Page_Button
              label="Next page"
              icon={ChevronRight}
              disabled={current_page >= page_count - 1}
              on_click={() => set_page_index(current_page + 1)}
            />
            <Page_Button
              label="Last page"
              icon={ChevronsRight}
              disabled={current_page >= page_count - 1}
              on_click={() => set_page_index(page_count - 1)}
              className="hidden sm:inline-flex"
            />
          </div>
        )}
      </div>
    </div>
  );
}

function Sort_Icon({ direction }: { direction: Sort_Direction | null }) {
  if (direction === "asc") return <ArrowUp className="size-3.5" />;
  if (direction === "desc") return <ArrowDown className="size-3.5" />;
  return <ArrowUpDown className="size-3.5 text-muted-foreground" />;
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
      <Icon className="size-5" />
    </Button>
  );
}

function sticky_cell_class(is_scrolled: boolean, background: string) {
  return cn("sticky left-0 z-10", background, is_scrolled && "shadow-[inset_-1px_0_0_var(--color-border)]");
}

function get_range_text(total: number, current_page: number, page_size: number) {
  if (total === 0) return "0 results";
  const start = current_page * page_size + 1;
  const end = Math.min(total, (current_page + 1) * page_size);
  return `${format_count(start)}–${format_count(end)} of ${format_count(total)}`;
}

function sort_rows<Row>(rows: Row[], columns: Data_Table_Column<Row>[], sort: Data_Table_Sort | null) {
  const indexed = rows.map((row, index) => ({ row, index }));
  const sort_value = sort ? columns.find((column) => column.id === sort.id)?.sort_value : undefined;
  if (!sort || !sort_value) return indexed;

  const factor = sort.direction === "asc" ? 1 : -1;
  return indexed.sort((a, b) => factor * compare_values(sort_value(a.row), sort_value(b.row)));
}

function compare_values(a: string | number, b: string | number) {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
}
