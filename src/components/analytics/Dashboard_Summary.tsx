"use client";

import { Armchair, CalendarDays, Clock, Heart, History, MessageCircle, MessageSquare, Search } from "lucide-react";
import { useDashboard_View } from "@/components/analytics/shared/Dashboard_View";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { t } from "@/i18n/texts";
import { day_to_date, to_day } from "@/lib/dashboard/calendar_day";
import { type Watch_Patterns, type Watch_Sitting, get_watch_patterns } from "@/lib/dashboard/watch_patterns";
import { get_watch_views } from "@/lib/dashboard/watch_views";
import {
  format_day_range,
  format_duration,
  format_estimate,
  format_period_of,
  format_time_range,
  format_weekday_date,
} from "@/lib/format";
import { get_story_day } from "@/stores/story/calculate_story_stats";
import { useData_store } from "@/stores/useData_store";

/** The dashboard's headline numbers: about watching, or how much the export holds when it has no watch history. */
export default function Dashboard_Summary() {
  const your_activity = useData_store((state) => (state.your_activity_is_valid ? state.your_activity : null));
  const watch_gaps = useData_store((state) => state.watch_gaps);
  const patterns =
    your_activity && get_watch_patterns(get_watch_views(your_activity["Watch History"].VideoList), watch_gaps);

  return (
    <section aria-labelledby="dashboard-summary-heading">
      <h2
        id="dashboard-summary-heading"
        className="sr-only"
      >
        {t("watching.summary_title")}
      </h2>
      {patterns ? <Watch_Tiles patterns={patterns} /> : <Count_Tiles />}
    </section>
  );
}

function Watch_Tiles({ patterns }: { patterns: Watch_Patterns }) {
  const { show_watched_videos } = useDashboard_View();
  const { total, days, sittings } = patterns;
  const busiest = days.reduce<(typeof days)[number] | undefined>(
    (best, day) => (!best || day.videos >= best.videos ? day : best),
    undefined,
  );
  const as_busy = days.filter((day) => day.videos === busiest?.videos).length;
  const longest = sittings.reduce<(typeof sittings)[number] | undefined>(
    (best, sitting) => (!best || sitting.end - sitting.start >= best.end - best.start ? sitting : best),
    undefined,
  );

  const as_long = sittings.filter(({ start, end }) => longest && end - start === longest.end - longest.start).length;

  return (
    <Stat_Grid>
      <Stat_Tile
        size="lg"
        icon={History}
        label={t("watching.summary_videos")}
        value={total.videos}
        detail={format_day_range(day_to_date(patterns.first_day), day_to_date(patterns.last_day))}
      />
      <Stat_Tile
        size="lg"
        icon={Clock}
        label={t("watching.summary_time")}
        value={t("watching.summary_time_value", { time: format_estimate(total.estimated_ms) })}
        detail={t("watching.summary_time_per_day", { time: format_estimate(total.estimated_ms / days.length) })}
      />
      {busiest && (
        <Stat_Tile
          size="lg"
          icon={CalendarDays}
          label={t("watching.summary_busiest_day")}
          value={t("watching.video_count", { count: busiest.videos })}
          detail={describe_busiest_day(busiest.day, as_busy)}
          action={{
            label: t("watching.see_videos"),
            on_click: () => show_watched_videos(busiest.day),
          }}
        />
      )}
      {longest && (
        <Stat_Tile
          size="lg"
          icon={Armchair}
          label={t("watching.summary_sitting")}
          value={format_duration(longest.end - longest.start)}
          detail={describe_sitting(longest, as_long)}
        />
      )}
    </Stat_Grid>
  );
}

function describe_busiest_day(day: number, times: number) {
  const date = format_weekday_date(day_to_date(day));
  return times > 1 ? t("watching.summary_busiest_day_ties", { times, date }) : date;
}

/** After midnight, the date is the day before: the same one as in the tile of the busiest day. */
function describe_sitting({ start, end }: Watch_Sitting, times: number) {
  const day = get_story_day(start);
  const is_night = day !== to_day(new Date(start));
  const values = { date: format_weekday_date(day_to_date(day)), hours: format_time_range(start, end) };
  if (times > 1) {
    return t(is_night ? "watching.summary_sitting_night_ties" : "watching.summary_sitting_day_ties", {
      times,
      ...values,
    });
  }
  return t(is_night ? "watching.summary_sitting_night" : "watching.summary_sitting_day", values);
}

function Count_Tiles() {
  const your_activity = useData_store((state) => (state.your_activity_is_valid ? state.your_activity : null));
  const comment = useData_store((state) => (state.comment_is_valid ? state.comment : null));
  const direct_message = useData_store((state) => (state.direct_message_is_valid ? state.direct_message : null));

  const lists = [
    {
      id: "likes",
      label: t("watching.summary_likes"),
      icon: Heart,
      dates: your_activity?.["Like List"].ItemFavoriteList.map((item) => item.date),
    },
    {
      id: "searches",
      label: t("watching.summary_searches"),
      icon: Search,
      dates: your_activity?.Searches.SearchList.map((item) => item.Date),
    },
    {
      id: "comments",
      label: t("watching.summary_comments"),
      icon: MessageSquare,
      dates: comment?.Comments.CommentsList.map((item) => item.date),
    },
    {
      id: "messages",
      label: t("watching.summary_messages"),
      icon: MessageCircle,
      dates:
        direct_message &&
        Object.values(direct_message["Direct Messages"].ChatHistory).flatMap((items) => items.map((item) => item.Date)),
    },
  ];

  return (
    <Stat_Grid>
      {lists.map(
        ({ id, label, icon, dates }) =>
          dates && (
            <Stat_Tile
              key={id}
              size="lg"
              icon={icon}
              label={label}
              value={dates.length}
              detail={format_period_of(dates) || undefined}
            />
          ),
      )}
    </Stat_Grid>
  );
}
