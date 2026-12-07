"use client";

import { Armchair, CalendarDays, Clock, Heart, History, MessageCircle, MessageSquare, Search } from "lucide-react";
import { useDashboard_View } from "@/components/analytics/shared/Dashboard_View";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { day_to_date } from "@/lib/dashboard/calendar_day";
import { type Watch_Patterns, get_watch_patterns } from "@/lib/dashboard/watch_patterns";
import { get_watch_views } from "@/lib/dashboard/watch_views";
import {
  format_count,
  format_day_range,
  format_duration,
  format_estimate,
  format_period_of,
  format_time_range,
  format_weekday_date,
  pluralize,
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
        Highlights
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
        label="Videos in your watch history"
        value={total.videos}
        detail={format_day_range(day_to_date(patterns.first_day), day_to_date(patterns.last_day))}
      />
      <Stat_Tile
        size="lg"
        icon={Clock}
        label="Time watched, estimated"
        value={`About ${format_estimate(total.estimated_ms)}`}
        detail={`${format_estimate(total.estimated_ms / days.length)} on a day with videos`}
      />
      {busiest && (
        <Stat_Tile
          size="lg"
          icon={CalendarDays}
          label="Busiest day"
          value={pluralize(busiest.videos, "video", "videos")}
          detail={`${describe_ties(as_busy)}${format_weekday_date(day_to_date(busiest.day))}`}
          action={{
            label: "See these videos",
            on_click: () => show_watched_videos(busiest.day),
          }}
        />
      )}
      {longest && (
        <Stat_Tile
          size="lg"
          icon={Armchair}
          label="Longest sitting"
          value={format_duration(longest.end - longest.start)}
          detail={`${describe_ties(as_long)}${describe_day(longest.start)}, ${format_time_range(longest.start, longest.end)}`}
        />
      )}
    </Stat_Grid>
  );
}

function describe_ties(times: number) {
  return times > 1 ? `${format_count(times)} times, the latest on ` : "";
}

/** After midnight, the day before: the same one as in the tile of the busiest day. */
function describe_day(time: number) {
  const day = format_weekday_date(day_to_date(get_story_day(time)));
  return day === format_weekday_date(time) ? day : `Night of ${day}`;
}

function Count_Tiles() {
  const your_activity = useData_store((state) => (state.your_activity_is_valid ? state.your_activity : null));
  const comment = useData_store((state) => (state.comment_is_valid ? state.comment : null));
  const direct_message = useData_store((state) => (state.direct_message_is_valid ? state.direct_message : null));

  const lists = [
    {
      label: "Liked videos",
      icon: Heart,
      dates: your_activity?.["Like List"].ItemFavoriteList.map((item) => item.date),
    },
    { label: "Searches", icon: Search, dates: your_activity?.Searches.SearchList.map((item) => item.Date) },
    { label: "Comments", icon: MessageSquare, dates: comment?.Comments.CommentsList.map((item) => item.date) },
    {
      label: "Messages",
      icon: MessageCircle,
      dates:
        direct_message &&
        Object.values(direct_message["Direct Messages"].ChatHistory).flatMap((items) => items.map((item) => item.Date)),
    },
  ];

  return (
    <Stat_Grid>
      {lists.map(
        ({ label, icon, dates }) =>
          dates && (
            <Stat_Tile
              key={label}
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
