import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { type Date_Input, format_date, format_relative, format_time, to_date } from "@/lib/format";

/**
 * An absolute date and time with the relative age beneath it, always visible (no hover needed). On phones the time
 * may move to its own line; from `sm` up the date and time stay on one line.
 */
export default function Date_Cell({ date }: { date: Date_Input }) {
  const parsed = to_date(date);
  if (!parsed) return <Empty_Value label={String(date).trim() || "No date"} />;

  return (
    <span className="block">
      <time
        dateTime={parsed.toISOString()}
        className="block text-sm text-foreground tabular-nums sm:whitespace-nowrap"
      >
        <span className="whitespace-nowrap">{format_date(parsed)},</span>{" "}
        <span className="whitespace-nowrap">{format_time(parsed)}</span>
      </time>
      <span className="block text-xs whitespace-nowrap text-muted-foreground">{format_relative(parsed)}</span>
    </span>
  );
}

export function date_sort_value(date: Date_Input): number {
  return to_date(date)?.getTime() ?? 0;
}
