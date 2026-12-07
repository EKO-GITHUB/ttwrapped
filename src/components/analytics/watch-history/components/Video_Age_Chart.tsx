import { Hourglass } from "lucide-react";
import Column_Chart from "@/components/analytics/shared/Column_Chart";
import Data_Table, { type Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import { External_Link } from "@/components/analytics/shared/video_columns";
import type { Text_Key } from "@/i18n/messages";
import { t, t_rich } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { type Age_Group_Id, type Video_Ages, calculate_video_ages } from "@/lib/dashboard/video_age";
import type { Watch_View } from "@/lib/dashboard/watch_views";
import { format_count, format_date, format_percent } from "@/lib/format";
import { format_age } from "@/stores/story/number_text";

type Age_Row = { id: Age_Group_Id; videos: number; share: number };

const GROUP_NAMES: Record<Age_Group_Id, { name: Text_Key; tick: Text_Key }> = {
  day: { name: "watching.age_day", tick: "watching.age_day_short" },
  week: { name: "watching.age_week", tick: "watching.age_week_short" },
  month: { name: "watching.age_month", tick: "watching.age_month_short" },
  year: { name: "watching.age_year", tick: "watching.age_year_short" },
  older: { name: "watching.age_older", tick: "watching.age_older_short" },
};

export default function Video_Age_Chart({ views }: { views: Watch_View[] }) {
  const ages = calculate_video_ages(views);
  if (!ages) return null;

  const rows = ages.groups.map((group): Age_Row => ({ ...group, share: group.videos / ages.videos }));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
      <Column_Chart
        icon={Hourglass}
        title={t("watching.age_title")}
        axis_label={t("watching.axis_videos")}
        columns={rows.map((row) => ({
          id: row.id,
          value: row.videos,
          name: t(GROUP_NAMES[row.id].name),
          detail: t("watching.age_detail", { videos: row.videos, share: format_percent(row.share) }),
          tick: t(GROUP_NAMES[row.id].tick),
        }))}
        table={
          <Data_Table
            columns={AGE_TABLE_COLUMNS}
            rows={rows}
            caption={t("watching.age_table")}
            cell_class_name="text-sm text-foreground"
            csv={{ file_name: "tiktok_video_ages", columns: AGE_CSV_COLUMNS }}
          />
        }
      />
      <Age_Summary ages={ages} />
    </div>
  );
}

function Age_Summary({ ages: { videos, different, median_ms, oldest } }: { ages: Video_Ages }) {
  return (
    <div className="grid max-w-prose content-center gap-2 text-sm text-muted-foreground">
      <p>
        {t_rich("watching.age_typical", {
          age: format_age(median_ms),
          strong: (children) => <strong className="font-semibold text-foreground">{children}</strong>,
        })}
      </p>
      {oldest && (
        <>
          <p>
            {t("watching.age_oldest", {
              posted: format_date(oldest.uploaded, "long"),
              watched: format_date(oldest.watched, "long"),
            })}
          </p>
          <External_Link href={oldest.link}>{t("watching.age_oldest_link")}</External_Link>
        </>
      )}
      <p className="text-xs">
        {videos < different
          ? t("watching.age_note_partial", { known: videos, all: different })
          : t("watching.age_note")}
      </p>
    </div>
  );
}

const AGE_TABLE_COLUMNS: Data_Table_Column<Age_Row>[] = [
  { id: "age", header: t("watching.age_table_age"), cell: (row) => t(GROUP_NAMES[row.id].tick) },
  { id: "videos", header: t("watching.table_videos"), align: "end", cell: (row) => format_count(row.videos) },
  { id: "share", header: t("watching.table_share"), align: "end", cell: (row) => format_percent(row.share) },
];

const AGE_CSV_COLUMNS: Csv_Column<Age_Row>[] = [
  { header: t("watching.age_csv_age"), value: (row) => t(GROUP_NAMES[row.id].name) },
  { header: t("watching.csv_videos"), value: (row) => row.videos },
];
