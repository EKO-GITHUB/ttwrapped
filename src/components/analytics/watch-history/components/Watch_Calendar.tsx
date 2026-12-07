import { CalendarCheck, CalendarDays, CalendarX, Flame } from "lucide-react";
import { useDashboard_View } from "@/components/analytics/shared/Dashboard_View";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import { t } from "@/i18n/texts";
import { day_to_date, to_day } from "@/lib/dashboard/calendar_day";
import type { Day_Run, Watch_Day, Watch_Patterns } from "@/lib/dashboard/watch_patterns";
import { format_day_range } from "@/lib/format";

export default function Watch_Calendar({ patterns }: { patterns: Watch_Patterns }) {
  const { show_watched_videos } = useDashboard_View();
  const { days, days_covered, longest_streak, longest_break } = patterns;

  return (
    <>
      <Stat_Grid className="sm:grid-cols-3">
        <Stat_Tile
          icon={CalendarCheck}
          label={t("watching.calendar_days")}
          value={days.length}
          detail={t("watching.calendar_days_detail", {
            days: days_covered,
            period: format_day_range(day_to_date(patterns.first_day), day_to_date(patterns.last_day)),
          })}
        />
        <Stat_Tile
          icon={Flame}
          label={t("watching.calendar_streak")}
          value={t("watching.calendar_streak_days", { days: longest_streak.days })}
          detail={describe_run(longest_streak)}
        />
        <Stat_Tile
          icon={CalendarX}
          label={t("watching.calendar_break")}
          value={
            longest_break ? t("watching.day_count", { count: longest_break.days }) : t("watching.calendar_break_none")
          }
          detail={longest_break ? describe_run(longest_break) : t("watching.calendar_break_none_detail")}
        />
      </Stat_Grid>

      <Subsection
        icon={CalendarDays}
        title={t("watching.calendar_title")}
      >
        <Activity_Map
          data={list_days(days)}
          date_field="date"
          title={t("watching.calendar_title")}
          describe_count={(count) => t("watching.video_count", { count })}
          day_action={{ label: t("watching.see_videos"), on_click: (date) => show_watched_videos(to_day(date)) }}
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
  const period = format_day_range(day_to_date(run.first_day), day_to_date(run.last_day));
  return run.times === 1 ? period : t("watching.calendar_run_ties", { times: run.times, period });
}
