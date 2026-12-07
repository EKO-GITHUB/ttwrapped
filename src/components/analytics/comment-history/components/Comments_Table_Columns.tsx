import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import Text_Cell from "@/components/analytics/shared/Text_Cell";
import { date_column } from "@/components/analytics/shared/date_column";
import { External_Link } from "@/components/analytics/shared/video_columns";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { get_web_address } from "@/lib/given_text";
import { Comment_Item } from "@/types/App_Data_Schema";

export const comments_table_columns: Data_Table_Column<Comment_Item>[] = [
  {
    id: "comment",
    header: t("activity.comments_table_comment"),
    cell: (row) => {
      const link = get_post_link(row);
      return (
        <>
          {row.comment.trim() ? (
            <Text_Cell
              text={row.comment}
              className="text-sm text-foreground"
            />
          ) : (
            <Empty_Value
              label={t("activity.no_text")}
              className="text-sm"
            />
          )}
          {link && <External_Link href={link}>{t("activity.comments_table_open_post")}</External_Link>}
        </>
      );
    },
    search_value: (row) => row.comment,
  },
  date_column((row) => row.date),
];

export const comments_csv_columns: Csv_Column<Comment_Item>[] = [
  { header: t("activity.comments_csv_date"), date: (row) => row.date },
  { header: t("activity.comments_table_comment"), value: (row) => row.comment },
  { header: t("activity.comments_csv_post"), value: get_post_link },
];

/** The post somebody commented on. Not every export has it, and it goes by three names. */
function get_post_link(row: Comment_Item) {
  return [row["original post link"], row.originalPostUrl, row.url].map(get_web_address).find(Boolean);
}
