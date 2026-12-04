"use client";

import { Search } from "lucide-react";
import { type ReactNode, useState } from "react";
import Data_Table, { type Data_Table_Column, type Data_Table_Sort } from "@/components/analytics/shared/Data_Table";

export default function Activity_Table<Row>({
  rows,
  columns,
  title,
  icon,
  searchable = false,
  initial_sort,
}: {
  rows: Row[];
  columns: Data_Table_Column<Row>[];
  title: string;
  icon?: ReactNode;
  searchable?: boolean;
  initial_sort?: Data_Table_Sort;
}) {
  const [query, set_query] = useState("");

  const visible_rows = searchable ? filter_rows(rows, columns, query) : rows;

  return (
    <div className="w-full min-w-0 space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h4 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
          {icon}
          {title}
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">({rows.length})</span>
        </h4>

        {searchable && (
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => set_query(e.target.value)}
              placeholder="Search..."
              aria-label={`Search ${title}`}
              className="h-9 w-full rounded-lg border border-gray-200 bg-white pr-4 pl-9 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 sm:w-64 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </div>
        )}
      </div>

      <Data_Table
        columns={columns}
        rows={visible_rows}
        caption={title}
        initial_sort={initial_sort}
        cell_class_name="text-sm text-gray-600 dark:text-gray-300"
      />
    </div>
  );
}

function filter_rows<Row>(rows: Row[], columns: Data_Table_Column<Row>[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return rows;
  return rows.filter((row) =>
    columns.some((column) => column.search_value?.(row).toLowerCase().includes(needle) ?? false),
  );
}
