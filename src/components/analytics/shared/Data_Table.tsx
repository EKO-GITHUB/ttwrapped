"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight } from "lucide-react";
import { Fragment, type ReactNode, useId, useState } from "react";
import List_Footer, { get_page_count } from "@/components/analytics/shared/List_Footer";
import Save_Csv_Button from "@/components/analytics/shared/Save_Csv_Button";
import { Button } from "@/components/ui/button";
import { useScroll_Edges } from "@/hooks/useScroll_Edges";
import { t } from "@/i18n/texts";
import type { Csv_File } from "@/lib/dashboard/csv";
import { get_locales } from "@/lib/format";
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
  /** The video or web address a table search matches for this column, when a link or a video's number is typed. */
  search_link?: (row: Row) => string;
  /** The day a table search matches for this column, typed as "sep 12" or "2026-09": a number, see calendar_day.ts. */
  search_day?: (row: Row) => number | null;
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
  csv,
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
  /** Adds "Save as CSV", which saves every row of `rows`, not only the visible page, in the order shown. */
  csv?: Csv_File<Row>;
}) {
  const id_prefix = useId();
  const [sort, set_sort] = useState<Data_Table_Sort | null>(initial_sort ?? null);
  const [page_index, set_page_index] = useState(0);
  const [paged_rows, set_paged_rows] = useState(rows);
  const [expanded_rows, set_expanded_rows] = useState<ReadonlySet<Row>>(new Set());
  const { ref: scroller_ref, can_scroll_start, can_scroll_end } = useScroll_Edges();

  if (paged_rows !== rows) {
    set_paged_rows(rows);
    set_page_index(0);
  }

  const order = get_row_order(rows, columns, sort);
  const current_page = Math.min(page_index, get_page_count(rows.length, page_size) - 1);
  const page_rows = pick_rows(rows, order.slice(current_page * page_size, (current_page + 1) * page_size));
  const column_count = columns.length + (row_details ? 1 : 0);
  const is_scrollable = can_scroll_start || can_scroll_end;
  const sticky_index = sticky_first_column && !row_details ? 0 : -1;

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
                    <span className="sr-only">{t("shared.table_details_header")}</span>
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
                        column.align === "end" ? "text-end" : "text-start",
                        column.fit && "w-px whitespace-nowrap",
                        index === sticky_index && sticky_cell_class(can_scroll_start, "bg-muted"),
                      )}
                    >
                      {column.sort_value ? (
                        <button
                          type="button"
                          onClick={() => handle_sort(column.id)}
                          className="relative inline-flex items-center gap-1 rounded-sm tracking-wider uppercase before:absolute before:-inset-x-1 before:-inset-y-3.5 hover:text-foreground"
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
                    {t("shared.table_no_results")}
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
                                <ChevronRight className="text-muted-foreground rtl:-scale-x-100" />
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
                            column.align === "end" && "text-end tabular-nums",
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
            className="pointer-events-none absolute inset-y-0 end-0 w-8 bg-linear-to-l from-card rtl:bg-linear-to-r"
          />
        )}
      </div>

      <List_Footer
        total={rows.length}
        page={current_page}
        page_size={page_size}
        on_page_change={set_page_index}
        summary={summary}
        action={
          csv && (
            <Save_Csv_Button
              file={csv}
              list_name={caption}
              get_rows={() => pick_rows(rows, order).map(({ row }) => row)}
            />
          )
        }
        className="border-t border-border bg-muted/50 px-4 py-2"
      />
    </div>
  );
}

function Sort_Icon({ direction }: { direction: Sort_Direction | null }) {
  if (direction === "asc") return <ArrowUp className="size-3.5" />;
  if (direction === "desc") return <ArrowDown className="size-3.5" />;
  return <ArrowUpDown className="size-3.5 text-muted-foreground" />;
}

function sticky_cell_class(is_scrolled: boolean, background: string) {
  return cn(
    "sticky start-0 z-10",
    background,
    is_scrolled && "shadow-[inset_-1px_0_0_var(--color-border)] rtl:shadow-[inset_1px_0_0_var(--color-border)]",
  );
}

/**
 * The order the rows are shown in, as their places in `rows`. Each sort value is read once, and rows that already have
 * the right order (an export lists the newest first) aren't sorted, because a list can have hundreds of thousands.
 */
function get_row_order<Row>(rows: Row[], columns: Data_Table_Column<Row>[], sort: Data_Table_Sort | null) {
  const order = Array.from(rows, (_, index) => index);
  const sort_value = sort ? columns.find((column) => column.id === sort.id)?.sort_value : undefined;
  if (!sort || !sort_value) return order;

  const values = rows.map(sort_value);
  const factor = sort.direction === "asc" ? 1 : -1;
  const collator = new Intl.Collator(get_locales(), { numeric: true, sensitivity: "base" });
  const compare = (a: number, b: number) => factor * compare_values(values[a] ?? "", values[b] ?? "", collator);
  const is_sorted = order.every((index) => index === 0 || compare(index - 1, index) <= 0);
  return is_sorted ? order : order.sort(compare);
}

function pick_rows<Row>(rows: Row[], order: number[]) {
  return order.flatMap((index) => {
    const row = rows[index];
    return row === undefined ? [] : [{ row, index }];
  });
}

function compare_values(a: string | number, b: string | number, collator: Intl.Collator) {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return collator.compare(String(a), String(b));
}
