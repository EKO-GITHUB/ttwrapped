"use client";

import Column_Chart, { type Chart_Column } from "@/components/analytics/shared/Column_Chart";
import Data_Table, { type Data_Table_Column } from "@/components/analytics/shared/Data_Table";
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
  pluralize,
} from "@/lib/format";
import { useData_store } from "@/stores/useData_store";

type Hour_Row = Watch_Total & { hour: number; share: number };

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** Below this, a month's daily average says little. */
const FEWEST_DAYS = 7;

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
        When you watched
      </h2>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <Month_Chart patterns={patterns} />
        <Hour_Chart patterns={patterns} />
        <Weekday_Chart patterns={patterns} />
      </div>
      <p className="max-w-prose text-xs text-muted-foreground">
        TikTok doesn&apos;t save how long you watched. The time is an estimate: the gap until the next video, 3 minutes
        at most. Hours and days are in your current time zone.
        {watch_gaps.length > 0 && ` ${describe_gaps(watch_gaps)}`}
      </p>
    </section>
  );
}

function Month_Chart({ patterns }: { patterns: Watch_Patterns }) {
  const { months } = patterns;
  const short_months = months.filter((month) => month.days < FEWEST_DAYS);
  const show_every = Math.ceil(months.length / 7);

  const columns = months.map((month, index): Chart_Column => {
    const has_tick = index % show_every === 0;
    return {
      id: get_month_id(month),
      value: month.videos_per_day,
      name: format_month(new Date(month.year, month.month)),
      detail: describe_total(month, `${format_average(month.videos_per_day)} a day`),
      tick: has_tick ? MONTH_NAMES[month.month] : undefined,
      tick_note: has_tick && (index === 0 || month.month < show_every) ? String(month.year) : undefined,
      is_light: month.days < FEWEST_DAYS,
    };
  });

  return (
    <Column_Chart
      title="By month"
      axis_label="Videos a day, on average"
      columns={columns}
      light_note={
        short_months.length > 0
          ? `Lighter: only a few days are in your watch history, which runs from ${format_date(day_to_date(patterns.first_day))} to ${format_date(day_to_date(patterns.last_day))}.`
          : undefined
      }
      table={
        <Data_Table
          columns={MONTH_TABLE_COLUMNS}
          rows={months}
          caption="Videos by month"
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
      title="By hour of the day"
      axis_label="Videos"
      columns={rows.map((row) => ({
        id: String(row.hour),
        value: row.videos,
        name: format_hour_span(row.hour),
        detail: describe_total(row, `${format_share(row.share)} of all`),
        tick: row.hour % 6 === 0 ? format_hour(row.hour) : undefined,
      }))}
      table={
        <Data_Table
          columns={HOUR_TABLE_COLUMNS}
          rows={rows}
          caption="Videos by hour of the day"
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

  return (
    <Column_Chart
      title="By day of the week"
      axis_label="Videos a day, on average"
      columns={rows.map((row) => ({
        id: String(row.weekday),
        value: row.videos_per_day,
        name: `${get_weekday_name(row)}s`,
        detail: describe_total(row, `${format_average(row.videos_per_day)} a day`),
        tick: get_weekday_name(row).slice(0, 3),
      }))}
      table={
        <Data_Table
          columns={WEEKDAY_TABLE_COLUMNS}
          rows={rows}
          caption="Videos by day of the week"
          page_size={8}
          cell_class_name="text-sm text-foreground"
          csv={{ file_name: "tiktok_watching_by_weekday", columns: WEEKDAY_CSV_COLUMNS }}
        />
      }
    />
  );
}

const MONTH_TABLE_COLUMNS: Data_Table_Column<Watch_Month>[] = [
  { id: "month", header: "Month", cell: (row) => `${MONTH_NAMES[row.month]} ${row.year}` },
  videos_column(),
  per_day_column(),
  time_column(),
];

const HOUR_TABLE_COLUMNS: Data_Table_Column<Hour_Row>[] = [
  { id: "hour", header: "From", cell: (row) => format_hour(row.hour) },
  videos_column(),
  { id: "share", header: "Share", align: "end", cell: (row) => format_share(row.share) },
  time_column(),
];

const WEEKDAY_TABLE_COLUMNS: Data_Table_Column<Watch_Weekday>[] = [
  { id: "weekday", header: "Day", cell: (row) => get_weekday_name(row).slice(0, 3) },
  videos_column(),
  per_day_column(),
  time_column(),
];

const MONTH_CSV_COLUMNS: Csv_Column<Watch_Month>[] = [
  { header: "Month", value: get_month_id },
  ...total_csv_columns(),
  { header: "Days covered", value: (row) => row.days },
  { header: "Videos a day", value: (row) => round_to_tenth(row.videos_per_day) },
];

const HOUR_CSV_COLUMNS: Csv_Column<Hour_Row>[] = [
  { header: "Hour (0 to 23)", value: (row) => row.hour },
  ...total_csv_columns(),
];

const WEEKDAY_CSV_COLUMNS: Csv_Column<Watch_Weekday>[] = [
  { header: "Weekday", value: get_weekday_name },
  ...total_csv_columns(),
  { header: "Days covered", value: (row) => row.days },
  { header: "Videos a day", value: (row) => round_to_tenth(row.videos_per_day) },
];

function videos_column<Row extends Watch_Total>(): Data_Table_Column<Row> {
  return { id: "videos", header: "Videos", align: "end", cell: (row) => format_count(row.videos) };
}

function per_day_column<Row extends { videos_per_day: number }>(): Data_Table_Column<Row> {
  return {
    id: "per_day",
    header: "A day",
    align: "end",
    cell: (row) => format_average(row.videos_per_day),
  };
}

function time_column<Row extends Watch_Total>(): Data_Table_Column<Row> {
  return {
    id: "time",
    header: "Est. time",
    align: "end",
    fit: true,
    cell: (row) => (row.videos > 0 ? format_estimate(row.estimated_ms) : "0"),
  };
}

function total_csv_columns<Row extends Watch_Total>(): Csv_Column<Row>[] {
  return [
    { header: "Videos", value: (row) => row.videos },
    { header: "Estimated hours", value: (row) => round_to_tenth(row.estimated_ms / 3_600_000) },
  ];
}

function describe_total(total: Watch_Total, comparison: string) {
  if (total.videos === 0) return "No videos";
  const videos = pluralize(total.videos, "video", "videos");
  return `${videos}, ${comparison}, about ${format_estimate(total.estimated_ms)}`;
}

function format_average(value: number) {
  return value < 10 ? format_decimal(value) : format_count(Math.round(value));
}

function format_hour_span(hour: number) {
  return `${format_hour(hour)} to ${format_hour((hour + 1) % 24)}`;
}

function format_share(share: number) {
  return share > 0 && share < 0.01 ? "under 1%" : `${Math.round(share * 100)}%`;
}

function get_month_id(month: Watch_Month) {
  return `${month.year}-${String(month.month + 1).padStart(2, "0")}`;
}

function get_weekday_name(row: Watch_Weekday) {
  return WEEKDAY_NAMES[row.weekday] ?? "";
}

function round_to_tenth(value: number) {
  return Math.round(value * 10) / 10;
}
