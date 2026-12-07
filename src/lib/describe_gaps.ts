import { t } from "@/i18n/texts";
import { format_day_range } from "@/lib/format";
import type { Watch_Gap } from "@/stores/types";

export function describe_gaps(gaps: Watch_Gap[]): string {
  const ranges = gaps.toReversed().map(({ last_before, first_after }) => format_day_range(last_before, first_after));
  const dates = ranges.reduce((listed, range) => t("shared.watch_gaps_list", { dates: listed, more_dates: range }));
  return t("shared.watch_gaps", { dates });
}
