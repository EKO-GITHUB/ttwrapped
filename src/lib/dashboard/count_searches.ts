import { to_date } from "@/lib/format";
import type { Your_Activity } from "@/types/App_Data_Schema";

export type Search_Count = {
  /** As it was last typed. */
  term: string;
  times: number;
  first_time: number | null;
  last_time: number | null;
};

/** Each thing somebody searched for, the most frequent first. Upper and lower case count as the same. */
export function count_searches(searches: Your_Activity["Searches"]["SearchList"]): Search_Count[] {
  const counts = new Map<string, Search_Count>();
  for (const item of searches) {
    const term = item.SearchTerm.trim();
    if (!term) continue;
    const time = to_date(item.Date)?.getTime() ?? null;
    const count = counts.get(term.toLowerCase());
    if (!count) {
      counts.set(term.toLowerCase(), { term, times: 1, first_time: time, last_time: time });
      continue;
    }
    count.times += 1;
    if (time === null) continue;
    if (count.first_time === null || time < count.first_time) count.first_time = time;
    if (count.last_time === null || time > count.last_time) {
      count.last_time = time;
      count.term = term;
    }
  }
  return Array.from(counts.values()).sort((a, b) => b.times - a.times || (b.last_time ?? 0) - (a.last_time ?? 0));
}
