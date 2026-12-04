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
  page_size = 10,
  cell_class_name = "",
  summary,
  row_details,
}: {
  columns: Data_Table_Column<Row>[];
  rows: Row[];
  /** Accessible name of the table (visually hidden). */
  caption: string;
  initial_sort?: Data_Table_Sort;
  page_size?: number;
  cell_class_name?: string;
  /** Shown next to the page count, e.g. "(25 total)". */
  summary?: ReactNode;
  /** Rows that open into a full-width details row, toggled by a leading button column. */
  row_details?: Data_Table_Row_Details<Row>;
}) {
  const id_prefix = useId();
  const [sort, set_sort] = useState<Data_Table_Sort | null>(initial_sort ?? null);
  const [page_index, set_page_index] = useState(0);
  const [expanded_rows, set_expanded_rows] = useState<ReadonlySet<Row>>(new Set());

  const sorted_rows = sort_rows(rows, columns, sort);
  const page_count = Math.max(1, Math.ceil(sorted_rows.length / page_size));
  const current_page = Math.min(page_index, page_count - 1);
  const page_rows = sorted_rows.slice(current_page * page_size, (current_page + 1) * page_size);
  const column_count = columns.length + (row_details ? 1 : 0);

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
    <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-max">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-gray-50 dark:bg-gray-800/50">
            <tr>
              {row_details && (
                <th
                  scope="col"
                  className="w-10 px-4 py-3"
                >
                  <span className="sr-only">Details</span>
                </th>
              )}
              {columns.map((column) => {
                const direction = sort?.id === column.id ? sort.direction : null;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : undefined}
                    className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300"
                  >
                    {column.sort_value ? (
                      <button
                        type="button"
                        onClick={() => handle_sort(column.id)}
                        className="inline-flex items-center gap-1 tracking-wider uppercase hover:text-gray-900 dark:hover:text-gray-100"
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
          <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-900">
            {page_rows.length === 0 && (
              <tr>
                <td
                  colSpan={column_count}
                  className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400"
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
                  <tr className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    {row_details && (
                      <td className="px-4 py-3">
                        {can_expand && (
                          <button
                            type="button"
                            onClick={() => handle_toggle_row(row)}
                            aria-expanded={is_expanded}
                            aria-controls={is_expanded ? details_id : undefined}
                            aria-label={row_details.label(row)}
                            className="rounded p-1 transition-colors hover:bg-gray-200 dark:hover:bg-gray-700"
                          >
                            {is_expanded ? (
                              <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                            )}
                          </button>
                        )}
                      </td>
                    )}
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={cn("px-4 py-3", cell_class_name, column.class_name)}
                      >
                        {column.cell(row)}
                      </td>
                    ))}
                  </tr>
                  {is_expanded && row_details && (
                    <tr id={details_id}>
                      <td
                        colSpan={column_count}
                        className="bg-gray-50 px-4 py-4 dark:bg-gray-800/30"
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

      <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800/50">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Page {current_page + 1} of {page_count}
          </span>
          {summary && <span className="text-sm text-gray-500 dark:text-gray-400">{summary}</span>}
        </div>

        <div className="flex items-center gap-2">
          <Page_Button
            label="First page"
            icon={ChevronsLeft}
            disabled={current_page === 0}
            on_click={() => set_page_index(0)}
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
          />
        </div>
      </div>
    </div>
  );
}

function Sort_Icon({ direction }: { direction: Sort_Direction | null }) {
  if (direction === "asc") return <ArrowUp className="h-3.5 w-3.5" />;
  if (direction === "desc") return <ArrowDown className="h-3.5 w-3.5" />;
  return <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" />;
}

function Page_Button({
  label,
  icon: Icon,
  disabled,
  on_click,
}: {
  label: string;
  icon: LucideIcon;
  disabled: boolean;
  on_click: () => void;
}) {
  return (
    <button
      type="button"
      onClick={on_click}
      disabled={disabled}
      aria-label={label}
      className="rounded p-1 transition-colors hover:bg-gray-200 disabled:opacity-50 disabled:hover:bg-transparent dark:hover:bg-gray-700"
    >
      <Icon className="h-5 w-5" />
    </button>
  );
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
