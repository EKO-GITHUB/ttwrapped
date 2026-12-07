import { Armchair } from "lucide-react";
import { useDashboard_View } from "@/components/analytics/shared/Dashboard_View";
import Data_Table, { type Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Text_Button from "@/components/analytics/shared/Text_Button";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import type { Watch_Sitting } from "@/lib/dashboard/watch_patterns";
import { format_count, format_duration, format_time_range, format_weekday_date } from "@/lib/format";
import { get_story_day } from "@/stores/story/calculate_story_stats";

export default function Longest_Sittings({ sittings }: { sittings: Watch_Sitting[] }) {
  const { show_watched_videos } = useDashboard_View();

  const columns: Data_Table_Column<Watch_Sitting>[] = [
    {
      id: "start",
      header: t("watching.sittings_table_when"),
      sort_value: (row) => row.start,
      cell: (row) => (
        <>
          <Text_Button onClick={() => show_watched_videos(get_story_day(row.start))}>
            {format_weekday_date(row.start)}
          </Text_Button>
          <span className="block text-xs text-muted-foreground">{format_time_range(row.start, row.end)}</span>
        </>
      ),
    },
    {
      id: "length",
      header: t("watching.sittings_table_length"),
      align: "end",
      fit: true,
      sort_value: (row) => row.end - row.start,
      cell: (row) => format_duration(row.end - row.start),
    },
    {
      id: "videos",
      header: t("watching.table_videos"),
      align: "end",
      fit: true,
      cell: (row) => format_count(row.videos),
    },
  ];

  return (
    <Subsection
      icon={Armchair}
      title={t("watching.sittings_title")}
    >
      <Data_Table
        columns={columns}
        rows={sittings}
        caption={t("watching.sittings_title")}
        initial_sort={{ id: "length", direction: "desc" }}
        page_size={5}
        cell_class_name="text-sm text-foreground"
        csv={{ file_name: "tiktok_sittings", columns: SITTING_CSV_COLUMNS }}
      />
      <p className="max-w-prose text-xs text-muted-foreground">{t("watching.sittings_note")}</p>
    </Subsection>
  );
}

const SITTING_CSV_COLUMNS: Csv_Column<Watch_Sitting>[] = [
  { header: t("watching.sittings_csv_start"), date: (row) => row.start },
  { header: t("watching.sittings_csv_end"), date: (row) => row.end },
  { header: t("watching.sittings_csv_minutes"), value: (row) => Math.floor((row.end - row.start) / 60_000) },
  { header: t("watching.csv_videos"), value: (row) => row.videos },
];
