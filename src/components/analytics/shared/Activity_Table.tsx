"use client";

import type { LucideIcon } from "lucide-react";
import { type ComponentProps, type Ref, useDeferredValue, useState } from "react";
import Data_Table, { type Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Search_Input from "@/components/analytics/shared/Search_Input";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { filter_rows } from "@/components/analytics/shared/filter_rows";
import { t } from "@/i18n/texts";

type Activity_Table_Props<Row> = Pick<
  ComponentProps<typeof Data_Table<Row>>,
  "initial_sort" | "page_size" | "csv" | "sticky_first_column"
> & {
  rows: Row[];
  columns: Data_Table_Column<Row>[];
  title: string;
  icon: LucideIcon;
  /** What can be typed into the search box ("A date or a word"). Without it there is no search box. */
  search_hint?: string;
  /** Set both to keep the search outside, so that another part of the page can fill it in. */
  query?: string;
  on_query_change?: (query: string) => void;
  heading_ref?: Ref<HTMLHeadingElement>;
  /** One sentence above the table about what it counts. */
  note?: string;
};

/** A titled table with a search box that finds words and dates. */
export default function Activity_Table<Row>({
  rows,
  columns,
  title,
  icon,
  search_hint,
  query: outer_query,
  on_query_change,
  heading_ref,
  note,
  ...table_props
}: Activity_Table_Props<Row>) {
  const [own_query, set_own_query] = useState("");
  const query = outer_query ?? own_query;

  // Filtering a long list takes longer than a key press, so typing doesn't wait for it.
  const visible_rows = filter_rows(rows, columns, useDeferredValue(query));
  const is_filtered = visible_rows.length !== rows.length;

  return (
    <Subsection
      icon={icon}
      title={title}
      count={rows.length}
      heading_ref={heading_ref}
      action={
        search_hint && (
          <Search_Input
            query={query}
            on_query_change={on_query_change ?? set_own_query}
            label={t("shared.search_table_label", { title })}
            placeholder={search_hint}
            className="sm:w-64"
          />
        )
      }
    >
      {note && <p className="max-w-prose text-xs text-muted-foreground">{note}</p>}
      <Data_Table
        {...table_props}
        columns={columns}
        rows={visible_rows}
        caption={title}
        cell_class_name="text-sm text-muted-foreground"
        summary={is_filtered ? t("shared.table_filtered_from", { total: rows.length }) : undefined}
      />
    </Subsection>
  );
}
