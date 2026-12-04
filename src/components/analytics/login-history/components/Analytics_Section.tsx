import { useMemo } from "react";
import Stat_Grid, { Stat_List, Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { format_date, format_decimal, format_period_of, pluralize, to_date } from "@/lib/format";
import { Login_History_Item } from "@/types/TikTok_Data_Schema";

export default function Analytics_Section({ login_history }: { login_history: Login_History_Item[] }) {
  const analytics = useMemo(() => {
    const unique_counts = calculate_unique_counts(login_history);
    const logins_by_day = group_logins_by_day(login_history);
    const daily_stats = calculate_daily_stats(login_history, logins_by_day);
    const most_common_hour = calculate_most_common_hour(login_history);
    const most_common_day_of_week = calculate_most_common_day_of_week(login_history);
    const avg_time_between_logins = calculate_avg_time_between_logins(login_history);

    return {
      total_logins: login_history.length,
      ...unique_counts,
      ...daily_stats,
      most_common_hour,
      most_common_day_of_week,
      avg_time_between_logins,
    };
  }, [login_history]);

  return (
    <div className="grid gap-4">
      <Stat_Grid period={format_period_of(login_history.map((login) => login.Date))}>
        <Stat_Tile
          size="lg"
          label="Logins"
          value={analytics.total_logins}
          detail={`${format_decimal(analytics.avg_logins_per_day)} per active day on average`}
        />
        <Stat_Tile
          size="lg"
          label="Devices"
          value={analytics.unique_devices}
          detail={pluralize(analytics.unique_ips, "IP address", "IP addresses")}
        />
        <Stat_Tile
          size="lg"
          label="Busiest day"
          value={analytics.max_day.date ? format_date(analytics.max_day.date) : "None"}
          detail={analytics.max_day.date ? pluralize(analytics.max_day.count, "login", "logins") : undefined}
        />
        <Stat_Tile
          size="lg"
          label="Usual login time"
          value={analytics.total_logins > 0 ? analytics.most_common_hour.formatted : "None"}
          detail={analytics.total_logins > 0 ? `Mostly on ${analytics.most_common_day_of_week.day}s` : undefined}
        />
      </Stat_Grid>

      <Stat_List
        items={[
          {
            label: "Time between logins",
            value: analytics.avg_time_between_logins,
            detail: "on the same day, on average",
          },
          {
            label: "Quietest day",
            value: analytics.min_day.date ? format_date(analytics.min_day.date) : "None",
            detail: analytics.min_day.date ? pluralize(analytics.min_day.count, "login", "logins") : undefined,
          },
          { label: "Network types", value: analytics.unique_networks },
          { label: "Carriers", value: analytics.unique_carriers },
        ]}
      />
    </div>
  );
}

function calculate_unique_counts(login_history: Login_History_Item[]) {
  const unique_ips = new Set(login_history.map((item) => item.IP));
  const unique_devices = new Set(login_history.map((item) => `${item.DeviceModel}-${item.DeviceSystem}`));
  const unique_networks = new Set(login_history.map((item) => item.NetworkType));
  const unique_carriers = new Set(login_history.map((item) => item.Carrier).filter((c) => c && c.trim() !== ""));

  return {
    unique_ips: unique_ips.size,
    unique_devices: unique_devices.size,
    unique_networks: unique_networks.size,
    unique_carriers: unique_carriers.size,
  };
}

function group_logins_by_day(login_history: Login_History_Item[]) {
  const logins_by_day = new Map<string, number>();
  login_history.forEach((login) => {
    const date = to_date(login.Date);
    if (!date) return;
    const day_key = local_day_key(date);
    logins_by_day.set(day_key, (logins_by_day.get(day_key) || 0) + 1);
  });
  return logins_by_day;
}

function calculate_daily_stats(login_history: Login_History_Item[], logins_by_day: Map<string, number>) {
  const total_days = logins_by_day.size;
  const avg_logins_per_day = total_days > 0 ? login_history.length / total_days : 0;

  let max_day = { date: "", count: 0 };
  let min_day = { date: "", count: Infinity };

  logins_by_day.forEach((count, date) => {
    if (count > max_day.count) {
      max_day = { date, count };
    }
    if (count < min_day.count) {
      min_day = { date, count };
    }
  });

  return {
    avg_logins_per_day,
    max_day,
    min_day: min_day.count !== Infinity ? min_day : { date: "", count: 0 },
  };
}

function calculate_most_common_hour(login_history: Login_History_Item[]) {
  const hour_counts = new Map<number, number>();
  login_history.forEach((login) => {
    const date = to_date(login.Date);
    if (!date) return;
    const hour = date.getHours();
    hour_counts.set(hour, (hour_counts.get(hour) || 0) + 1);
  });

  let most_common_hour = { hour: 0, count: 0 };
  hour_counts.forEach((count, hour) => {
    if (count > most_common_hour.count) {
      most_common_hour = { hour, count };
    }
  });

  return {
    hour: most_common_hour.hour,
    formatted: `${most_common_hour.hour % 12 || 12} ${most_common_hour.hour >= 12 ? "PM" : "AM"}`,
    count: most_common_hour.count,
  };
}

function calculate_most_common_day_of_week(login_history: Login_History_Item[]) {
  const day_of_week_counts = new Map<number, number>();
  const day_names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  login_history.forEach((login) => {
    const date = to_date(login.Date);
    if (!date) return;
    const day = date.getDay();
    day_of_week_counts.set(day, (day_of_week_counts.get(day) || 0) + 1);
  });

  let most_common_day_of_week = { day: 0, count: 0 };
  day_of_week_counts.forEach((count, day) => {
    if (count > most_common_day_of_week.count) {
      most_common_day_of_week = { day, count };
    }
  });

  return {
    day: day_names[most_common_day_of_week.day] ?? "",
    count: most_common_day_of_week.count,
  };
}

function calculate_avg_time_between_logins(login_history: Login_History_Item[]) {
  const time_diffs: number[] = [];
  const logins_by_day = new Map<string, Date[]>();

  login_history.forEach((login) => {
    const date = to_date(login.Date);
    if (!date) return;
    const day_key = local_day_key(date);
    const dates = logins_by_day.get(day_key);
    if (dates) {
      dates.push(date);
    } else {
      logins_by_day.set(day_key, [date]);
    }
  });

  logins_by_day.forEach((dates) => {
    if (dates.length > 1) {
      const sorted = dates.sort((a, b) => a.getTime() - b.getTime());
      sorted.slice(1).forEach((date, index) => {
        const previous = sorted[index];
        if (previous) time_diffs.push(date.getTime() - previous.getTime());
      });
    }
  });

  const avg_time_ms = time_diffs.length > 0 ? time_diffs.reduce((sum, diff) => sum + diff, 0) / time_diffs.length : 0;

  if (time_diffs.length === 0) return "None";
  const hours = avg_time_ms / (1000 * 60 * 60);
  if (hours < 1) return pluralize(Math.round(avg_time_ms / (1000 * 60)), "minute", "minutes");
  const rounded_hours = format_decimal(hours);
  return `${rounded_hours} ${rounded_hours === "1" ? "hour" : "hours"}`;
}

function local_day_key(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
