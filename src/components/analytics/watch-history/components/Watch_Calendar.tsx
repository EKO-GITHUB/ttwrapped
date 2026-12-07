import { CalendarCheck, CalendarDays, CalendarX, Flame } from "lucide-react";
import { useDashboard_View } from "@/components/analytics/shared/Dashboard_View";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import { day_to_date, to_day } from "@/lib/dashboard/calendar_day";
import type { Day_Run, Watch_Day, Watch_Patterns } from "@/lib/dashboard/watch_patterns";
import { format_count, format_day_range, pluralize } from "@/lib/format";

export default function Watch_Calendar({ patterns }: { patterns: Watch_Patterns }) {
  const { show_watched_videos } = useDashboard_View();
  const { days, days_covered, longest_streak, longest_break } = patterns;

  return (
    <>
      <Stat_Grid className="sm:grid-cols-3">
        <Stat_Tile
          icon={CalendarCheck}
          label="Days with videos"
          value={days.length}
          detail={`Of ${pluralize(days_covered, "day", "days")}, ${format_day_range(day_to_date(patterns.first_day), day_to_date(patterns.last_day))}`}
        />
        <Stat_Tile
          icon={Flame}
          label="Longest streak"
          value={`${pluralize(longest_streak.days, "day", "days")}${longest_streak.days > 1 ? " in a row" : ""}`}
          detail={describe_run(longest_streak)}
        />
        <Stat_Tile
          icon={CalendarX}
          label="Longest break"
          value={longest_break ? pluralize(longest_break.days, "day", "days") : "None"}
          detail={longest_break ? describe_run(longest_break) : "You watched every day"}
        />
      </Stat_Grid>

      <Subsection
        icon={CalendarDays}
        title="Videos per day"
      >
        <Activity_Map
          data={list_days(days)}
          date_field="date"
          title="Videos per day"
          singular_label="video"
          plural_label="videos"
          day_action={{ label: "See these videos", on_click: (date) => show_watched_videos(to_day(date)) }}
        />
      </Subsection>
    </>
  );
}

/** One entry per video, dated by the day it counts to: the map would put one after midnight on the next day. */
function list_days(days: Watch_Day[]) {
  return days.flatMap(
    ({ day, videos }) => new Array(videos).fill({ date: day_to_date(day).getTime() }) as { date: number }[],
  );
}

function describe_run(run: Day_Run) {
  const dates = format_day_range(day_to_date(run.first_day), day_to_date(run.last_day));
  if (run.times === 1) return dates;
  return `${format_count(run.times)} times, last ${dates}`;
}
