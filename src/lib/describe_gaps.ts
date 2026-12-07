import { format_day_range } from "@/lib/format";
import type { Watch_Gap } from "@/stores/types";

export function describe_gaps(gaps: Watch_Gap[]): string {
  const ranges = gaps.toReversed().map(({ last_before, first_after }) => format_day_range(last_before, first_after));
  return `None of your files has the watch history between these dates, so the days aren't counted: ${ranges.join("; ")}.`;
}
