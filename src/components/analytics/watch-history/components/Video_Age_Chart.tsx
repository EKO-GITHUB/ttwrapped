import { Hourglass } from "lucide-react";
import Column_Chart from "@/components/analytics/shared/Column_Chart";
import Data_Table, { type Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import { External_Link } from "@/components/analytics/shared/video_columns";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { type Age_Group_Id, type Video_Ages, calculate_video_ages } from "@/lib/dashboard/video_age";
import type { Watch_View } from "@/lib/dashboard/watch_views";
import { format_count, format_date, pluralize } from "@/lib/format";
import { format_age } from "@/stores/story/number_text";

type Age_Row = { id: Age_Group_Id; videos: number; share: number };

const GROUP_NAMES: Record<Age_Group_Id, { name: string; tick: string }> = {
  day: { name: "Less than a day old", tick: "Under a day" },
  week: { name: "1 to 7 days old", tick: "1 to 7 days" },
  month: { name: "7 to 30 days old", tick: "7 to 30 days" },
  year: { name: "1 to 12 months old", tick: "1 to 12 months" },
  older: { name: "More than a year old", tick: "Over a year" },
};

export default function Video_Age_Chart({ views }: { views: Watch_View[] }) {
  const ages = calculate_video_ages(views);
  if (!ages) return null;

  const rows = ages.groups.map((group): Age_Row => ({ ...group, share: group.videos / ages.videos }));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
      <Column_Chart
        icon={Hourglass}
        title="How old the videos were"
        axis_label="Videos"
        columns={rows.map((row) => ({
          id: row.id,
          value: row.videos,
          name: GROUP_NAMES[row.id].name,
          detail: `${pluralize(row.videos, "video", "videos")}, ${Math.round(row.share * 100)}%`,
          tick: GROUP_NAMES[row.id].tick,
        }))}
        table={
          <Data_Table
            columns={AGE_TABLE_COLUMNS}
            rows={rows}
            caption="How old the videos were when you watched them"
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
        A typical video was <strong className="font-semibold text-foreground">{format_age(median_ms)}</strong> when it
        reached you: half were newer, half older.
        {oldest &&
          ` The oldest one you stayed on was posted on ${format_date(oldest.uploaded, "long")}, and you watched it on ${format_date(oldest.watched, "long")}.`}
      </p>
      {oldest && <External_Link href={oldest.link}>Open the oldest video</External_Link>}
      <p className="text-xs">
        The day a video was posted is part of its link
        {videos < different &&
          `, but could only be read for ${format_count(videos)} of ${format_count(different)} videos`}
        . Each video counts once, when it first came up.
      </p>
    </div>
  );
}

const AGE_TABLE_COLUMNS: Data_Table_Column<Age_Row>[] = [
  { id: "age", header: "Age", cell: (row) => GROUP_NAMES[row.id].tick },
  { id: "videos", header: "Videos", align: "end", cell: (row) => format_count(row.videos) },
  { id: "share", header: "Share", align: "end", cell: (row) => `${Math.round(row.share * 100)}%` },
];

const AGE_CSV_COLUMNS: Csv_Column<Age_Row>[] = [
  { header: "Age when watched", value: (row) => GROUP_NAMES[row.id].name },
  { header: "Videos", value: (row) => row.videos },
];
