"use client";

import type { LucideIcon } from "lucide-react";
import { Search } from "lucide-react";
import { useState } from "react";
import Data_Table, { type Data_Table_Column, type Data_Table_Sort } from "@/components/analytics/shared/Data_Table";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { Input } from "@/components/ui/input";
import { format_count } from "@/lib/format";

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
  icon: LucideIcon;
  searchable?: boolean;
  initial_sort?: Data_Table_Sort;
}) {
  const [query, set_query] = useState("");

  const visible_rows = searchable ? filter_rows(rows, columns, query) : rows;
  const is_filtered = visible_rows.length !== rows.length;

  return (
    <Subsection
      icon={icon}
      title={title}
      count={rows.length}
      action={
        searchable && (
          <div className="relative sm:w-64">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => set_query(e.target.value)}
              placeholder="Search..."
              aria-label={`Search ${title}`}
              className="pl-9"
            />
          </div>
        )
      }
    >
      <Data_Table
        columns={columns}
        rows={visible_rows}
        caption={title}
        initial_sort={initial_sort}
        cell_class_name="text-sm text-muted-foreground"
        summary={is_filtered ? `(filtered from ${format_count(rows.length)})` : undefined}
      />
    </Subsection>
  );
}

function filter_rows<Row>(rows: Row[], columns: Data_Table_Column<Row>[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return rows;
  return rows.filter((row) =>
    columns.some((column) => column.search_value?.(row).toLowerCase().includes(needle) ?? false),
  );
}
