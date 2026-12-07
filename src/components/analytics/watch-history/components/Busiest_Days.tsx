import { TrendingUp } from "lucide-react";
import { useDashboard_View } from "@/components/analytics/shared/Dashboard_View";
import Data_Table, { type Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Text_Button from "@/components/analytics/shared/Text_Button";
import { day_to_date } from "@/lib/dashboard/calendar_day";
import type { Csv_Column } from "@/lib/dashboard/csv";
import type { Watch_Day } from "@/lib/dashboard/watch_patterns";
import { format_count, format_estimate, format_weekday_date } from "@/lib/format";

export default function Busiest_Days({ days }: { days: Watch_Day[] }) {
  const { show_watched_videos } = useDashboard_View();

  const columns: Data_Table_Column<Watch_Day>[] = [
    {
      id: "day",
      header: "Day",
      sort_value: (row) => row.day,
      cell: (row) => (
        <Text_Button onClick={() => show_watched_videos(row.day)}>
          {format_weekday_date(day_to_date(row.day))}
        </Text_Button>
      ),
    },
    {
      id: "videos",
      header: "Videos",
      align: "end",
      fit: true,
      sort_value: (row) => row.videos,
      cell: (row) => format_count(row.videos),
    },
    { id: "time", header: "Est. time", align: "end", fit: true, cell: (row) => format_estimate(row.estimated_ms) },
  ];

  return (
    <Subsection
      icon={TrendingUp}
      title="Busiest days"
    >
      <Data_Table
        columns={columns}
        rows={days}
        caption="Busiest days"
        initial_sort={{ id: "videos", direction: "desc" }}
        page_size={5}
        cell_class_name="text-sm text-foreground"
        csv={{ file_name: "tiktok_days", columns: DAY_CSV_COLUMNS }}
      />
    </Subsection>
  );
}

const DAY_CSV_COLUMNS: Csv_Column<Watch_Day>[] = [
  { header: "Day (5 AM to 5 AM)", value: (row) => format_iso_day(day_to_date(row.day)) },
  { header: "Videos", value: (row) => row.videos },
  { header: "Estimated minutes", value: (row) => Math.round(row.estimated_ms / 60_000) },
];

function format_iso_day(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
}
