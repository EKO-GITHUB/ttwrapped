"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { X } from "lucide-react";
import { type KeyboardEvent, useMemo, useRef, useState } from "react";
import { Tooltip_Content, Tooltip_Provider, Tooltip_Trigger } from "@/components/ui/tooltip";
import { useScroll_Edges } from "@/hooks/useScroll_Edges";
import { get_locale, is_rtl, t } from "@/i18n/texts";
import { is_plausible_time } from "@/lib/export_date";
import { format_count, format_date, format_weekday, get_date_format, to_date } from "@/lib/format";
import { cn } from "@/lib/utils";

type Day_Data = {
  key: string;
  date: Date;
  count: number;
  /** False for the padding days before the first and after the last activity, which have no data. */
  in_range: boolean;
};

type Month_Label = {
  label: string;
  colspan: number;
};

type Heat_Class = {
  min: number;
  max: number;
  level: 1 | 2 | 3 | 4;
};

type Calendar = {
  /** The rows, 0 for Sunday, from the first day of the week in this language. */
  weekdays: number[];
  weeks: Day_Data[][];
  month_labels: Month_Label[];
  scale: Heat_Class[];
  active_days: number;
  busiest: { key: string; count: number };
  last_key: string;
};

type Activity_Map_Props<T> = {
  data: T[];
  date_field: keyof T;
  /** Names the calendar for screen readers ("Comments per day"). */
  title: string;
  /** "3 comments" */
  describe_count: (count: number) => string;
  /** A button in a day's tooltip that leads to what happened on it. Offer the same another way, outside the map. */
  day_action?: { label: string; on_click: (date: Date) => void };
};

/** A row is too low for a name of its own: Monday, Wednesday and Friday. */
const NAMED_WEEKDAYS = [1, 3, 5];

const HEAT_CLASSES = {
  1: "bg-heat-1",
  2: "bg-heat-2",
  3: "bg-heat-3",
  4: "bg-heat-4",
} as const;

const SHADES = Object.keys(HEAT_CLASSES).length;

/** Names of weekdays have different lengths in every language, so the fade at the edge hangs on the cell with the name. */
const SCROLL_CUE_CLASS =
  "after:pointer-events-none after:absolute after:start-full after:top-0 after:-bottom-[3px] after:w-6 after:bg-linear-to-r after:from-card rtl:after:bg-linear-to-l";

const NO_DATA_CLASS = "bg-transparent ring-1 ring-border ring-inset";

/**
 * A calendar heatmap of activity per day, one column per week. It opens on the newest weeks, uses one sequential
 * ramp whose shades split the active days into quarters, and states a summary in text. Keyboard users reach it as one
 * tab stop and move between days with the arrow keys; each day also carries a screen-reader label.
 */
export default function Activity_Map<T>({
  data,
  date_field,
  title,
  describe_count,
  day_action,
}: Activity_Map_Props<T>) {
  const [open_tooltip, set_open_tooltip] = useState<string | null>(null);
  const [focus_key, set_focus_key] = useState<string | null>(null);
  const table_ref = useRef<HTMLTableElement>(null);
  const { ref: scroller_ref, can_scroll_start } = useScroll_Edges({ start_at_end: true });

  const calendar = useMemo(() => build_calendar(data, date_field), [data, date_field]);

  if (!calendar) return null;

  const active_key = focus_key ?? calendar.last_key;
  const describe_day = (day: Day_Data) =>
    day.in_range
      ? t("shared.calendar_day", { date: format_date(day.date), amount: describe_count(day.count) })
      : t("shared.calendar_day_no_data", { date: format_date(day.date) });

  const handle_key_down = (event: KeyboardEvent<HTMLTableSectionElement>) => {
    if (!(event.target instanceof HTMLElement)) return;
    const week = Number(event.target.dataset.week);
    const day = Number(event.target.dataset.day);
    if (Number.isNaN(week) || Number.isNaN(day)) return;

    const next = get_next_position(event.key, week, day, calendar.weeks.length);
    if (!next) return;

    const cell = table_ref.current?.querySelector<HTMLElement>(`[data-week="${next.week}"][data-day="${next.day}"]`);
    if (!cell) return;
    event.preventDefault();
    cell.focus();
  };

  const handle_open_change = (key: string, open: boolean) => {
    set_open_tooltip((current) => (open ? key : current === key ? null : current));
  };

  return (
    <div className="grid w-full min-w-0 grid-cols-1 gap-3">
      <Tooltip_Provider delayDuration={50}>
        <div
          ref={scroller_ref}
          className="relative w-full overflow-x-auto pb-1"
        >
          <table
            ref={table_ref}
            className="border-separate border-spacing-[3px]"
          >
            <caption className="sr-only">{title}</caption>
            <thead aria-hidden>
              <tr>
                <td className={cn("sticky start-0 z-10 w-9 bg-card", can_scroll_start && SCROLL_CUE_CLASS)} />
                {calendar.month_labels.map((month, index) => (
                  <td
                    key={index}
                    colSpan={month.colspan}
                    className="h-6 text-start align-bottom text-xs whitespace-nowrap text-muted-foreground"
                  >
                    {month.label}
                  </td>
                ))}
              </tr>
            </thead>
            <tbody onKeyDown={handle_key_down}>
              {calendar.weekdays.map((weekday, day_index) => (
                <tr key={weekday}>
                  <th
                    scope="row"
                    className={cn(
                      "sticky start-0 z-10 w-9 bg-card pe-2 text-end text-xs leading-none font-normal whitespace-nowrap text-muted-foreground",
                      can_scroll_start && SCROLL_CUE_CLASS,
                    )}
                  >
                    {NAMED_WEEKDAYS.includes(weekday) && <span aria-hidden>{format_weekday(weekday, "short")}</span>}
                    <span className="sr-only">{format_weekday(weekday)}</span>
                  </th>
                  {calendar.weeks.map((week, week_index) => {
                    const day = week[day_index];
                    if (!day) return <td key={week_index} />;
                    return (
                      <TooltipPrimitive.Root
                        key={day.key}
                        open={open_tooltip === day.key}
                        onOpenChange={(open) => handle_open_change(day.key, open)}
                      >
                        <Tooltip_Trigger asChild>
                          <td
                            tabIndex={day.key === active_key ? 0 : -1}
                            data-week={week_index}
                            data-day={day_index}
                            onFocus={() => set_focus_key(day.key)}
                            onClick={(event) => {
                              event.preventDefault();
                              set_open_tooltip(open_tooltip === day.key ? null : day.key);
                            }}
                            className={cn(
                              "size-3.5 min-w-3.5 rounded-[3px] transition-opacity hover:opacity-80 focus-visible:outline-offset-1",
                              get_day_class(day, calendar.scale),
                            )}
                          >
                            <span className="sr-only">{describe_day(day)}</span>
                          </td>
                        </Tooltip_Trigger>
                        <Tooltip_Content
                          aria-label={describe_day(day)}
                          className="relative pe-9"
                        >
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              set_open_tooltip(null);
                            }}
                            className="absolute end-1 top-1 inline-grid size-6 place-items-center rounded-sm opacity-80 transition-opacity hover:opacity-100"
                            aria-label={t("shared.calendar_day_close")}
                          >
                            <X className="size-3.5" />
                          </button>
                          <p className="whitespace-nowrap tabular-nums">{describe_day(day)}</p>
                          {day_action && day.count > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                set_open_tooltip(null);
                                day_action.on_click(day.date);
                              }}
                              className="inline-flex min-h-6 items-center rounded-sm font-medium underline underline-offset-2 pointer-coarse:min-h-11"
                            >
                              {day_action.label}
                            </button>
                          )}
                        </Tooltip_Content>
                      </TooltipPrimitive.Root>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Tooltip_Provider>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        <p className="text-sm text-muted-foreground tabular-nums">
          {t("shared.calendar_active_days", { days: calendar.active_days })}
          {" · "}
          {t("shared.calendar_busiest_day", {
            date: format_date(calendar.busiest.key),
            amount: describe_count(calendar.busiest.count),
          })}
        </p>
        <div className="grid gap-1 lg:justify-items-end">
          <ul
            aria-label={t("shared.calendar_shades_label", { title })}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums"
          >
            <Legend_Item
              swatch_class={NO_DATA_CLASS}
              label={t("shared.calendar_shade_no_data")}
            />
            <Legend_Item
              swatch_class="bg-heat-0"
              label={format_count(0)}
            />
            {calendar.scale.map((heat_class) => (
              <Legend_Item
                key={heat_class.level}
                swatch_class={HEAT_CLASSES[heat_class.level]}
                label={describe_shade(heat_class)}
              />
            ))}
          </ul>
          {calendar.scale.length === SHADES && (
            <p className="text-xs text-muted-foreground">{t("shared.calendar_shades_note")}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Legend_Item({ swatch_class, label }: { swatch_class: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span
        aria-hidden
        className={cn("size-3.5 shrink-0 rounded-[3px]", swatch_class)}
      />
      {label}
    </li>
  );
}

function describe_shade({ min, max }: Heat_Class) {
  return min === max ? format_count(min) : t("shared.calendar_shade_range", { lowest: min, highest: max });
}

function build_calendar<T>(data: T[], date_field: keyof T): Calendar | null {
  const counts = count_by_day(data, date_field);
  const keys = Array.from(counts.keys()).sort();
  const first_key = keys[0];
  const last_key = keys.at(-1);
  if (!first_key || !last_key) return null;

  const first = key_to_date(first_key);
  const last = key_to_date(last_key);
  const weekdays = list_weekdays();
  const start = add_days(first, -weekdays.indexOf(first.getDay()));
  const end = add_days(last, 6 - weekdays.indexOf(last.getDay()));

  const weeks: Day_Data[][] = [];
  for (let week_start = start; week_start <= end; week_start = add_days(week_start, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, day_index) => {
        const date = add_days(week_start, day_index);
        const key = to_day_key(date);
        return { key, date, count: counts.get(key) ?? 0, in_range: key >= first_key && key <= last_key };
      }),
    );
  }

  let busiest = { key: first_key, count: 0 };
  for (const key of keys) {
    const count = counts.get(key) ?? 0;
    if (count >= busiest.count) busiest = { key, count };
  }

  return {
    weekdays,
    weeks,
    month_labels: build_month_labels(weeks),
    scale: build_heat_scale(Array.from(counts.values())),
    active_days: counts.size,
    busiest,
    last_key,
  };
}

/** Not every browser knows on which day the week starts. */
function list_weekdays() {
  const first_weekday = new Intl.Locale(get_locale()).getWeekInfo?.().firstDay ?? 7;
  return Array.from({ length: 7 }, (_, index) => (first_weekday + index) % 7);
}

function count_by_day<T>(data: T[], date_field: keyof T) {
  const counts = new Map<string, number>();
  const now = Date.now();
  for (const item of data) {
    const value = item[date_field];
    if (typeof value !== "string" && typeof value !== "number") continue;
    const date = to_date(value);
    if (!date || !is_plausible_time(date.getTime(), now)) continue;
    const key = to_day_key(date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function build_heat_scale(counts: number[]): Heat_Class[] {
  const sorted = counts.filter((count) => count > 0).sort((a, b) => a - b);
  const max = sorted.at(-1);
  if (max === undefined) return [];

  const upper_bounds = [0.25, 0.5, 0.75].map((quantile) => sorted[Math.ceil(quantile * sorted.length) - 1] ?? max);
  const ranges: { min: number; max: number }[] = [];
  let lower = 1;
  for (const upper of [...upper_bounds, max]) {
    if (upper < lower) continue;
    ranges.push({ min: lower, max: upper });
    lower = upper + 1;
  }

  return ranges.map((range, index) => ({ ...range, level: spread_level(index, ranges.length) }));
}

function spread_level(index: number, class_count: number): Heat_Class["level"] {
  if (class_count <= 1) return 3;
  const level = 1 + Math.round((index * 3) / (class_count - 1));
  return Math.min(4, Math.max(1, level)) as Heat_Class["level"];
}

function get_day_class(day: Day_Data, scale: Heat_Class[]) {
  if (!day.in_range) return NO_DATA_CLASS;
  if (day.count === 0) return "bg-heat-0";
  const heat_class = scale.find((candidate) => day.count <= candidate.max) ?? scale.at(-1);
  return heat_class ? HEAT_CLASSES[heat_class.level] : "bg-heat-0";
}

function build_month_labels(weeks: Day_Data[][]): Month_Label[] {
  const labels: (Month_Label & { month: number })[] = [];

  for (const week of weeks) {
    const first_day = week[0];
    if (!first_day) continue;
    const month = first_day.date.getMonth();
    const previous = labels.at(-1);
    if (previous && previous.month === month) {
      previous.colspan++;
    } else {
      labels.push({ month, label: get_date_format({ month: "short" }).format(first_day.date), colspan: 1 });
    }
  }

  return labels.map(({ label, colspan }) => ({ label: colspan < 3 ? "" : label, colspan }));
}

function get_next_position(key: string, week: number, day: number, week_count: number) {
  if (key === (is_rtl() ? "ArrowLeft" : "ArrowRight")) return week < week_count - 1 ? { week: week + 1, day } : null;
  if (key === (is_rtl() ? "ArrowRight" : "ArrowLeft")) return week > 0 ? { week: week - 1, day } : null;
  if (key === "ArrowDown") return day < 6 ? { week, day: day + 1 } : null;
  if (key === "ArrowUp") return day > 0 ? { week, day: day - 1 } : null;
  if (key === "Home") return { week: 0, day };
  if (key === "End") return { week: week_count - 1, day };
  return null;
}

function add_days(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function to_day_key(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function key_to_date(key: string) {
  const [year = 0, month = 1, day = 1] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}
