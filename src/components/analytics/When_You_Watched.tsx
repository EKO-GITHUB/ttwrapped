"use client";

import Column_Chart, { type Chart_Column } from "@/components/analytics/shared/Column_Chart";
import Data_Table, { type Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import { t } from "@/i18n/texts";
import { day_to_date } from "@/lib/dashboard/calendar_day";
import type { Csv_Column } from "@/lib/dashboard/csv";
import {
  type Watch_Month,
  type Watch_Patterns,
  type Watch_Total,
  type Watch_Weekday,
  get_watch_patterns,
} from "@/lib/dashboard/watch_patterns";
import { get_watch_views } from "@/lib/dashboard/watch_views";
import { describe_gaps } from "@/lib/describe_gaps";
import {
  format_count,
  format_date,
  format_decimal,
  format_estimate,
  format_hour,
  format_month,
  format_percent,
  format_weekday,
  get_date_format,
} from "@/lib/format";
import { useData_store } from "@/stores/useData_store";

type Hour_Row = Watch_Total & { hour: number; share: number };

/** Below this, a month's daily average says little. */
const FEWEST_DAYS = 7;

/** A name under a chart that is longer needs more room than English ones: "Tháng 10", "Jumatatu", "الأربعاء". */
const LONG_NAME = 6;

/** When somebody watched, by month, hour and weekday: the first thing under the headline numbers. */
export default function When_You_Watched() {
  const video_list = useData_store((state) =>
    state.your_activity_is_valid ? state.your_activity?.["Watch History"].VideoList : undefined,
  );
  const watch_gaps = useData_store((state) => state.watch_gaps);
  const patterns = video_list && get_watch_patterns(get_watch_views(video_list), watch_gaps);
  if (!patterns) return null;

  return (
    <section
      aria-labelledby="when-you-watched-heading"
      className="grid gap-5 rounded-xl border border-border bg-card p-4 sm:p-6"
    >
      <h2
        id="when-you-watched-heading"
        className="text-xl font-semibold text-foreground"
      >
        {t("watching.when_title")}
      </h2>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <Month_Chart patterns={patterns} />
        <Hour_Chart patterns={patterns} />
        <Weekday_Chart patterns={patterns} />
      </div>
      <div className="grid max-w-prose gap-1 text-xs text-muted-foreground">
        <p>{t("watching.when_note")}</p>
        {watch_gaps.length > 0 && <p>{describe_gaps(watch_gaps)}</p>}
      </div>
    </section>
  );
}

function Month_Chart({ patterns }: { patterns: Watch_Patterns }) {
  const { months } = patterns;
  const short_months = months.filter((month) => month.days < FEWEST_DAYS);
  const names = months.map((month) => get_date_format({ month: "short" }).format(get_first_date(month)));
  const show_every = Math.ceil(months.length / (has_long_name(names) ? 5 : 7));

  const columns = months.map((month, index): Chart_Column => {
    const has_tick = index % show_every === 0;
    return {
      id: get_month_id(month),
      value: month.videos_per_day,
      name: format_month(get_first_date(month)),
      detail: describe_total_per_day(month),
      tick: has_tick ? names[index] : undefined,
      tick_note: has_tick && (index === 0 || month.month < show_every) ? String(month.year) : undefined,
      is_light: month.days < FEWEST_DAYS,
    };
  });

  return (
    <Column_Chart
      title={t("watching.when_month_title")}
      axis_label={t("watching.when_axis_per_day")}
      columns={columns}
      light_note={
        short_months.length > 0
          ? t("watching.when_month_light_note", {
              first_day: format_date(day_to_date(patterns.first_day)),
              last_day: format_date(day_to_date(patterns.last_day)),
            })
          : undefined
      }
      table={
        <Data_Table
          columns={MONTH_TABLE_COLUMNS}
          rows={months}
          caption={t("watching.when_month_table")}
          page_size={8}
          cell_class_name="text-sm text-foreground"
          csv={{ file_name: "tiktok_watching_by_month", columns: MONTH_CSV_COLUMNS }}
        />
      }
    />
  );
}

function Hour_Chart({ patterns }: { patterns: Watch_Patterns }) {
  const rows = patterns.hours.map((hour, index): Hour_Row => ({
    ...hour,
    hour: index,
    share: hour.videos / patterns.total.videos,
  }));

  return (
    <Column_Chart
      title={t("watching.when_hour_title")}
      axis_label={t("watching.axis_videos")}
      columns={rows.map((row) => ({
        id: String(row.hour),
        value: row.videos,
        name: format_hour_span(row.hour),
        detail: describe_total_share(row),
        tick: row.hour % 6 === 0 ? format_hour(row.hour) : undefined,
      }))}
      table={
        <Data_Table
          columns={HOUR_TABLE_COLUMNS}
          rows={rows}
          caption={t("watching.when_hour_table")}
          page_size={8}
          cell_class_name="text-sm text-foreground"
          csv={{ file_name: "tiktok_watching_by_hour", columns: HOUR_CSV_COLUMNS }}
        />
      }
    />
  );
}

function Weekday_Chart({ patterns }: { patterns: Watch_Patterns }) {
  const [sunday, ...other_days] = patterns.weekdays;
  const rows = sunday ? [...other_days, sunday] : other_days;
  const names = rows.map((row) => format_weekday(row.weekday, "short"));
  const is_staggered = has_long_name(names);

  return (
    <Column_Chart
      title={t("watching.when_weekday_title")}
      axis_label={t("watching.when_axis_per_day")}
      columns={rows.map((row, index) => {
        const is_lower = is_staggered && index % 2 === 1;
        return {
          id: String(row.weekday),
          value: row.videos_per_day,
          name: format_weekday(row.weekday),
          detail: describe_total_per_day(row),
          tick: is_lower ? undefined : names[index],
          tick_note: is_lower ? names[index] : undefined,
        };
      })}
      table={
        <Data_Table
          columns={WEEKDAY_TABLE_COLUMNS}
          rows={rows}
          caption={t("watching.when_weekday_table")}
          page_size={8}
          cell_class_name="text-sm text-foreground"
          csv={{ file_name: "tiktok_watching_by_weekday", columns: WEEKDAY_CSV_COLUMNS }}
        />
      }
    />
  );
}

const MONTH_TABLE_COLUMNS: Data_Table_Column<Watch_Month>[] = [
  {
    id: "month",
    header: t("watching.when_month_table_month"),
    cell: (row) => get_date_format({ month: "short", year: "numeric" }).format(get_first_date(row)),
  },
  videos_column(),
  per_day_column(),
  time_column(),
];

const HOUR_TABLE_COLUMNS: Data_Table_Column<Hour_Row>[] = [
  {
    id: "hour",
    header: t("watching.when_hour_table_from"),
    cell: (row) => format_hour(row.hour),
    class_name: "whitespace-nowrap",
  },
  videos_column(),
  { id: "share", header: t("watching.table_share"), align: "end", cell: (row) => format_share(row.share) },
  time_column(),
];

const WEEKDAY_TABLE_COLUMNS: Data_Table_Column<Watch_Weekday>[] = [
  { id: "weekday", header: t("watching.table_day"), cell: (row) => format_weekday(row.weekday, "short") },
  videos_column(),
  per_day_column(),
  time_column(),
];

const MONTH_CSV_COLUMNS: Csv_Column<Watch_Month>[] = [
  { header: t("watching.when_csv_month"), value: get_month_id },
  ...total_csv_columns(),
  { header: t("watching.when_csv_days"), value: (row) => row.days },
  { header: t("watching.when_csv_per_day"), value: (row) => round_to_tenth(row.videos_per_day) },
];

const HOUR_CSV_COLUMNS: Csv_Column<Hour_Row>[] = [
  { header: t("watching.when_csv_hour"), value: (row) => row.hour },
  ...total_csv_columns(),
];

const WEEKDAY_CSV_COLUMNS: Csv_Column<Watch_Weekday>[] = [
  { header: t("watching.when_csv_weekday"), value: (row) => format_weekday(row.weekday) },
  ...total_csv_columns(),
  { header: t("watching.when_csv_days"), value: (row) => row.days },
  { header: t("watching.when_csv_per_day"), value: (row) => round_to_tenth(row.videos_per_day) },
];

function videos_column<Row extends Watch_Total>(): Data_Table_Column<Row> {
  return { id: "videos", header: t("watching.table_videos"), align: "end", cell: (row) => format_count(row.videos) };
}

function per_day_column<Row extends { videos_per_day: number }>(): Data_Table_Column<Row> {
  return {
    id: "per_day",
    header: t("watching.table_per_day"),
    align: "end",
    cell: (row) => format_decimal(round_average(row.videos_per_day)),
  };
}

function time_column<Row extends Watch_Total>(): Data_Table_Column<Row> {
  return {
    id: "time",
    header: t("watching.table_estimated_time"),
    align: "end",
    fit: true,
    cell: (row) => (row.videos > 0 ? format_estimate(row.estimated_ms) : format_count(0)),
  };
}

function total_csv_columns<Row extends Watch_Total>(): Csv_Column<Row>[] {
  return [
    { header: t("watching.csv_videos"), value: (row) => row.videos },
    { header: t("watching.when_csv_hours_watched"), value: (row) => round_to_tenth(row.estimated_ms / 3_600_000) },
  ];
}

function describe_total_per_day(total: Watch_Total & { videos_per_day: number }) {
  if (total.videos === 0) return t("watching.when_no_videos");
  const average = round_average(total.videos_per_day);
  return t("watching.when_detail_per_day", { videos: total.videos, average, ...get_time_values(total) });
}

function describe_total_share(total: Hour_Row) {
  if (total.videos === 0) return t("watching.when_no_videos");
  const share = format_share(total.share);
  return t("watching.when_detail_share", { videos: total.videos, share, ...get_time_values(total) });
}

function get_time_values({ estimated_ms }: Watch_Total) {
  return { time: format_estimate(estimated_ms), length: estimated_ms < 60_000 ? "under_a_minute" : "longer" };
}

function round_average(value: number) {
  return value < 10 ? round_to_tenth(value) : Math.round(value);
}

function format_hour_span(hour: number) {
  return t("watching.when_hour_span", { start: format_hour(hour), end: format_hour((hour + 1) % 24) });
}

function format_share(share: number) {
  return share > 0 && share < 0.01
    ? t("watching.share_under_one_percent", { one_percent: format_percent(0.01) })
    : format_percent(share);
}

function get_month_id(month: Watch_Month) {
  return `${month.year}-${String(month.month + 1).padStart(2, "0")}`;
}

function has_long_name(names: string[]) {
  return names.some((name) => name.length > LONG_NAME);
}

function get_first_date(month: Watch_Month) {
  return new Date(month.year, month.month);
}

function round_to_tenth(value: number) {
  return Math.round(value * 10) / 10;
}
