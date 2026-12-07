import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { Off_TikTok_Activity_DataList } from "@/types/App_Data_Schema";

export const activity_table_columns: Data_Table_Column<Off_TikTok_Activity_DataList>[] = [
  {
    id: "time",
    header: t("account.ads_table_time"),
    cell: (row) => <Date_Cell date={row.TimeStamp} />,
    sort_value: (row) => date_sort_value(row.TimeStamp),
  },
  {
    id: "event",
    header: t("account.ads_table_event"),
    cell: (row) =>
      row.Event.trim() ? (
        <span
          title={row.Event}
          className="block min-w-32 text-sm wrap-anywhere text-foreground"
        >
          <bdi>{format_event_name(row.Event)}</bdi>
        </span>
      ) : (
        <Empty_Value
          label={t("account.ads_unknown_event")}
          className="text-sm"
        />
      ),
  },
  {
    id: "source",
    header: t("account.ads_table_source"),
    cell: (row) => <bdi className="text-sm wrap-anywhere text-muted-foreground">{row.Source}</bdi>,
  },
];

export const activity_csv_columns: Csv_Column<Off_TikTok_Activity_DataList>[] = [
  { header: t("account.ads_table_time"), date: (row) => row.TimeStamp },
  { header: t("account.ads_table_event"), value: (row) => row.Event },
  { header: t("account.ads_table_source"), value: (row) => row.Source },
];

export function format_event_name(event: string) {
  const words = event
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[\s_-]+/)
    .filter(Boolean);
  if (words.length === 0) return event;

  const is_all_caps = words.every(is_upper_case);
  const sentence = words
    .map((word) => (!is_all_caps && word.length > 1 && is_upper_case(word) ? word : word.toLowerCase()))
    .join(" ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function is_upper_case(word: string) {
  return word === word.toUpperCase() && /[A-Z]/.test(word);
}
