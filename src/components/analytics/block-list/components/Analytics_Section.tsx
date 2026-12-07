import { useMemo } from "react";
import Stat_Grid, { Stat_List, Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { t } from "@/i18n/texts";
import { format_date, format_month, format_period_of, format_relative, to_date } from "@/lib/format";
import { Block_List_Item } from "@/types/App_Data_Schema";

export default function Analytics_Section({ blocked_users }: { blocked_users: Block_List_Item[] }) {
  const analytics = useMemo(() => {
    const blocks_this_year = get_blocks_this_year(blocked_users);
    const blocks_this_month = get_blocks_this_month(blocked_users);
    const most_recent = get_most_recent_block(blocked_users);

    const blocks_by_month = group_blocks_by_month(blocked_users);
    const active_months = blocks_by_month.size;
    const avg_per_month = active_months > 0 ? Math.round((blocked_users.length / active_months) * 10) / 10 : 0;
    const peak_month = get_peak_month(blocks_by_month);
    const first_block = get_first_block(blocked_users);

    return {
      blocks_this_year,
      blocks_this_month,
      most_recent,
      active_months,
      avg_per_month,
      peak_month,
      first_block,
    };
  }, [blocked_users]);

  return (
    <div className="grid gap-4">
      <Stat_Grid period={format_period_of(blocked_users.map((user) => user.Date))}>
        <Stat_Tile
          size="lg"
          label={t("account.blocks_this_year")}
          value={t("account.blocks_value", { count: analytics.blocks_this_year })}
          detail={t("account.blocks_this_year_detail", { count: analytics.blocks_this_month })}
        />
        <Stat_Tile
          size="lg"
          label={t("account.blocks_monthly_average")}
          value={t("account.blocks_value", { count: analytics.avg_per_month })}
          detail={t("account.blocks_monthly_average_detail", { months: analytics.active_months })}
        />
        <Stat_Tile
          size="lg"
          label={t("account.peak_month")}
          value={analytics.peak_month.month}
          detail={t("account.blocks_count", { count: analytics.peak_month.count })}
        />
        <Stat_Tile
          size="lg"
          label={t("account.blocks_most_recent")}
          value={analytics.most_recent ? format_date(analytics.most_recent) : t("account.no_value")}
          detail={analytics.most_recent ? format_relative(analytics.most_recent) : undefined}
        />
      </Stat_Grid>

      <Stat_List
        items={[
          {
            label: t("account.blocks_first"),
            value: analytics.first_block ? format_date(analytics.first_block) : t("account.no_value"),
            detail: analytics.first_block ? format_relative(analytics.first_block) : undefined,
          },
        ]}
      />
    </div>
  );
}

function get_blocks_this_year(blocked_users: Block_List_Item[]) {
  const current_year = new Date().getFullYear();
  return blocked_users.filter((b) => to_date(b.Date)?.getFullYear() === current_year).length;
}

function get_blocks_this_month(blocked_users: Block_List_Item[]) {
  const now = new Date();
  const current_year = now.getFullYear();
  const current_month = now.getMonth();
  return blocked_users.filter((b) => {
    const date = to_date(b.Date);
    return date?.getFullYear() === current_year && date.getMonth() === current_month;
  }).length;
}

function get_most_recent_block(blocked_users: Block_List_Item[]) {
  let most_recent: Date | null = null;
  for (const user of blocked_users) {
    const date = to_date(user.Date);
    if (date && (!most_recent || date > most_recent)) most_recent = date;
  }
  return most_recent;
}

function group_blocks_by_month(blocked_users: Block_List_Item[]) {
  const blocks_by_month = new Map<string, number>();
  blocked_users.forEach((b) => {
    const date = to_date(b.Date);
    if (!date) return;
    const month_key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    blocks_by_month.set(month_key, (blocks_by_month.get(month_key) || 0) + 1);
  });
  return blocks_by_month;
}

function get_peak_month(blocks_by_month: Map<string, number>) {
  if (blocks_by_month.size === 0) return { month: t("account.no_value"), count: 0 };

  let most_active = { month: "", count: 0 };
  blocks_by_month.forEach((count, month_key) => {
    if (count > most_active.count) {
      most_active = { month: month_key, count };
    }
  });

  const [year = "", month = ""] = most_active.month.split("-");
  return { month: format_month(new Date(parseInt(year), parseInt(month) - 1)), count: most_active.count };
}

function get_first_block(blocked_users: Block_List_Item[]) {
  let first: Date | null = null;
  for (const user of blocked_users) {
    const date = to_date(user.Date);
    if (date && (!first || date < first)) first = date;
  }
  return first;
}
