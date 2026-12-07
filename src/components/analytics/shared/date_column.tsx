import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Date_Cell, { date_sort_value } from "@/components/analytics/shared/Date_Cell";
import { t } from "@/i18n/texts";
import { to_day } from "@/lib/dashboard/calendar_day";
import { type Date_Input, to_date } from "@/lib/format";

/** A date and time column that sorts by time and is found by typing a day, a month or a weekday. */
export function date_column<Row>(
  get_date: (row: Row) => Date_Input,
  header = t("shared.date_header"),
  id = "date",
): Data_Table_Column<Row> {
  return {
    id,
    header,
    cell: (row) => <Date_Cell date={get_date(row)} />,
    sort_value: (row) => date_sort_value(get_date(row)),
    search_day: (row) => {
      const date = to_date(get_date(row));
      return date && to_day(date);
    },
  };
}
