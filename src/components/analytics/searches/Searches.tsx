"use client";

import { ListOrdered, Search } from "lucide-react";
import Activity_Table from "@/components/analytics/shared/Activity_Table";
import Data_Table, { type Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Unreadable_Section from "@/components/analytics/shared/Unreadable_Section";
import { date_column } from "@/components/analytics/shared/date_column";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
import { type Search_Count, count_searches } from "@/lib/dashboard/count_searches";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { format_count, format_date, format_period_of } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import type { Your_Activity } from "@/types/App_Data_Schema";

type Search_Item = Your_Activity["Searches"]["SearchList"][number];

const SECTION = "searches";

export default function Searches() {
  const searches = useData_store((state) =>
    state.your_activity_is_valid ? state.your_activity?.Searches.SearchList : undefined,
  );

  if (!searches) {
    return (
      <Unreadable_Section
        value={SECTION}
        title={t("activity.searches_title")}
        icon={Search}
      />
    );
  }

  return (
    <Data_Section_Card
      value={SECTION}
      title={t("activity.searches_title")}
      description={t("activity.searches_description")}
      icon={<Search className="size-6" />}
      badge={t("activity.searches_count", { count: searches.length })}
    >
      {searches.length > 0 ? (
        <Searches_Content searches={searches} />
      ) : (
        <Empty_State
          variant="no_items"
          icon={Search}
          title={t("activity.searches_empty_title")}
          description={t("activity.searches_empty_text")}
        />
      )}
    </Data_Section_Card>
  );
}

function Searches_Content({ searches }: { searches: Search_Item[] }) {
  const counts = count_searches(searches);
  const top_search = counts[0];

  return (
    <Section_Body>
      <Stat_Grid
        period={format_period_of(searches.map((item) => item.Date))}
        className="sm:grid-cols-3"
      >
        <Stat_Tile
          label={t("activity.searches_total")}
          value={searches.length}
        />
        <Stat_Tile
          label={t("activity.searches_different")}
          value={counts.length}
        />
        {top_search && top_search.times > 1 && (
          <Stat_Tile
            kind="name"
            label={t("activity.searches_most_searched")}
            value={top_search.term}
            detail={t("activity.searches_times_count", { count: top_search.times })}
          />
        )}
      </Stat_Grid>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-6">
        <Activity_Table
          rows={searches}
          columns={SEARCH_COLUMNS}
          title={t("activity.searches_table_title")}
          icon={Search}
          search_hint={t("activity.hint_word_or_date")}
          initial_sort={{ id: "date", direction: "desc" }}
          page_size={10}
          csv={{ file_name: "tiktok_searches", columns: SEARCH_CSV_COLUMNS }}
        />
        <Subsection
          icon={ListOrdered}
          title={t("activity.searches_most_searched")}
          className="sm:[&>h3]:min-h-9"
        >
          <Data_Table
            columns={COUNT_COLUMNS}
            rows={counts}
            caption={t("activity.searches_most_searched")}
            initial_sort={{ id: "times", direction: "desc" }}
            page_size={10}
            cell_class_name="text-sm text-muted-foreground"
            csv={{ file_name: "tiktok_most_searched", columns: COUNT_CSV_COLUMNS }}
          />
        </Subsection>
      </div>
    </Section_Body>
  );
}

const SEARCH_COLUMNS: Data_Table_Column<Search_Item>[] = [
  {
    id: "term",
    header: t("activity.searches_table_search"),
    cell: (row) => <bdi className="font-medium wrap-anywhere text-foreground">{row.SearchTerm}</bdi>,
    sort_value: (row) => row.SearchTerm,
    search_value: (row) => row.SearchTerm,
  },
  date_column((row) => row.Date),
];

const COUNT_COLUMNS: Data_Table_Column<Search_Count>[] = [
  {
    id: "term",
    header: t("activity.searches_table_search"),
    cell: (row) => <bdi className="font-medium wrap-anywhere text-foreground">{row.term}</bdi>,
    sort_value: (row) => row.term,
  },
  {
    id: "times",
    header: t("activity.searches_table_times"),
    align: "end",
    fit: true,
    cell: (row) => format_count(row.times),
    sort_value: (row) => row.times,
  },
  {
    id: "last",
    header: t("activity.searches_table_last"),
    align: "end",
    fit: true,
    cell: (row) => (row.last_time === null ? "" : format_date(row.last_time)),
    sort_value: (row) => row.last_time ?? 0,
  },
];

const SEARCH_CSV_COLUMNS: Csv_Column<Search_Item>[] = [
  { header: t("activity.searches_csv_date"), date: (row) => row.Date },
  { header: t("activity.searches_table_search"), value: (row) => row.SearchTerm },
];

const COUNT_CSV_COLUMNS: Csv_Column<Search_Count>[] = [
  { header: t("activity.searches_table_search"), value: (row) => row.term },
  { header: t("activity.searches_table_times"), value: (row) => row.times },
  { header: t("activity.searches_csv_first"), date: (row) => row.first_time },
  { header: t("activity.searches_table_last"), date: (row) => row.last_time },
];
