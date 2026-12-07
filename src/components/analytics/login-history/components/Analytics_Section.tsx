import { useMemo } from "react";
import Stat_Grid, { Stat_List, Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { t } from "@/i18n/texts";
import { format_date, format_duration, format_hour, format_period_of, format_weekday, to_date } from "@/lib/format";
import { Login_History_Item } from "@/types/App_Data_Schema";

export default function Analytics_Section({ login_history }: { login_history: Login_History_Item[] }) {
  const analytics = useMemo(() => {
    const unique_counts = calculate_unique_counts(login_history);
    const logins_by_day = group_logins_by_day(login_history);
    const daily_stats = calculate_daily_stats(login_history, logins_by_day);

    return {
      total_logins: login_history.length,
      ...unique_counts,
      ...daily_stats,
      usual_hour: find_most_common(login_history, (date) => date.getHours()),
      usual_weekday: find_most_common(login_history, (date) => date.getDay()),
      time_between_logins: calculate_avg_time_between_logins(login_history),
    };
  }, [login_history]);
  const { usual_hour, usual_weekday, time_between_logins } = analytics;

  return (
    <div className="grid gap-4">
      <Stat_Grid period={format_period_of(login_history.map((login) => login.Date))}>
        <Stat_Tile
          size="lg"
          label={t("account.logins_total")}
          value={analytics.total_logins}
          detail={t("account.logins_total_detail", { average: analytics.avg_logins_per_day })}
        />
        <Stat_Tile
          size="lg"
          label={t("account.logins_devices")}
          value={analytics.unique_devices}
          detail={t("account.logins_devices_detail", { count: analytics.unique_ips })}
        />
        <Stat_Tile
          size="lg"
          label={t("account.logins_busiest_day")}
          value={analytics.max_day.date ? format_date(analytics.max_day.date) : t("account.no_value")}
          detail={analytics.max_day.date ? t("account.logins_count", { count: analytics.max_day.count }) : undefined}
        />
        <Stat_Tile
          size="lg"
          label={t("account.logins_usual_time")}
          value={usual_hour === null ? t("account.no_value") : format_hour(usual_hour)}
          detail={
            usual_weekday === null
              ? undefined
              : t("account.logins_usual_time_detail", { weekday: format_weekday(usual_weekday) })
          }
        />
      </Stat_Grid>

      <Stat_List
        items={[
          {
            label: t("account.logins_time_between"),
            value: time_between_logins === null ? t("account.no_value") : format_duration(time_between_logins),
            detail: t("account.logins_time_between_detail"),
          },
          {
            label: t("account.logins_quietest_day"),
            value: analytics.min_day.date ? format_date(analytics.min_day.date) : t("account.no_value"),
            detail: analytics.min_day.date ? t("account.logins_count", { count: analytics.min_day.count }) : undefined,
          },
          { label: t("account.logins_network_types"), value: analytics.unique_networks },
          { label: t("account.logins_carriers"), value: analytics.unique_carriers },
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

function find_most_common(login_history: Login_History_Item[], get_part: (date: Date) => number) {
  const counts = new Map<number, number>();
  login_history.forEach((login) => {
    const date = to_date(login.Date);
    if (!date) return;
    const part = get_part(date);
    counts.set(part, (counts.get(part) || 0) + 1);
  });

  let most_common: { part: number; count: number } | null = null;
  for (const [part, count] of counts) {
    if (!most_common || count > most_common.count) most_common = { part, count };
  }
  return most_common?.part ?? null;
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

  return time_diffs.length > 0 ? time_diffs.reduce((sum, diff) => sum + diff, 0) / time_diffs.length : null;
}

function local_day_key(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
