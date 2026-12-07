import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import { create_day_matcher } from "@/lib/dashboard/day_search";
import { to_search_text } from "@/lib/dashboard/find_text";
import { get_video_id } from "@/lib/dashboard/video_age";

/** Shorter numbers are dates: "2025" is in the number of many videos. So is "2026/09/12", as Japanese pages write them. */
const LINK_PATTERN = /\d{8}|\//;

/**
 * The rows whose text or date matches what somebody typed. A pasted video link is matched by its ID, because TikTok's
 * app and the export write the link to the same video differently.
 */
export function filter_rows<Row>(rows: Row[], columns: Data_Table_Column<Row>[], query: string): Row[] {
  const needle = get_video_id(query) ?? to_search_text(query);
  if (!needle) return rows;

  const matches_day = create_day_matcher(query);
  const can_be_link = !matches_day && LINK_PATTERN.test(needle);
  return rows.filter((row) =>
    columns.some((column) => {
      if (column.search_value && to_search_text(column.search_value(row)).includes(needle)) return true;
      if (can_be_link && column.search_link?.(row).toLowerCase().includes(needle)) return true;
      const day = matches_day && column.search_day?.(row);
      return typeof day === "number" && matches_day !== null && matches_day(day);
    }),
  );
}
