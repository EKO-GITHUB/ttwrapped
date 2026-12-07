import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { Off_TikTok_Activity_DataList } from "@/types/App_Data_Schema";

export const activity_table_columns: Data_Table_Column<Off_TikTok_Activity_DataList>[] = [
  {
    id: "time",
    header: "Time",
    cell: (row) => <Date_Cell date={row.TimeStamp} />,
    sort_value: (row) => date_sort_value(row.TimeStamp),
  },
  {
    id: "event",
    header: "Event",
    cell: (row) =>
      row.Event.trim() ? (
        <span
          title={row.Event}
          className="block min-w-32 text-sm wrap-anywhere text-foreground"
        >
          {format_event_name(row.Event)}
        </span>
      ) : (
        <Empty_Value
          label="Unknown"
          className="text-sm"
        />
      ),
  },
  {
    id: "source",
    header: "Source",
    cell: (row) => <span className="text-sm wrap-anywhere text-muted-foreground">{row.Source}</span>,
  },
];

export const activity_csv_columns: Csv_Column<Off_TikTok_Activity_DataList>[] = [
  { header: "Time", date: (row) => row.TimeStamp },
  { header: "Event", value: (row) => row.Event },
  { header: "Source", value: (row) => row.Source },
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
