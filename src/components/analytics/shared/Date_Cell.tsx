import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { t } from "@/i18n/texts";
import { type Date_Input, format_relative, split_date_time, to_date } from "@/lib/format";

/**
 * An absolute date and time with the relative age beneath it, always visible (no hover needed). On phones the date and
 * the time may be on two lines; from `sm` up they stay on one.
 */
export default function Date_Cell({ date }: { date: Date_Input }) {
  const parsed = to_date(date);
  if (!parsed) return <Empty_Value label={String(date).trim() || t("shared.date_missing")} />;

  const [first, second] = split_date_time(parsed);

  return (
    <span className="block">
      <time
        dateTime={parsed.toISOString()}
        className="block text-sm text-foreground tabular-nums sm:whitespace-nowrap"
      >
        <span className="whitespace-nowrap">{first}</span> <span className="whitespace-nowrap">{second}</span>
      </time>
      <span className="block text-xs whitespace-nowrap text-muted-foreground">{format_relative(parsed)}</span>
    </span>
  );
}

export function date_sort_value(date: Date_Input): number {
  return to_date(date)?.getTime() ?? 0;
}
