import { ExternalLink } from "lucide-react";
import type { Data_Table_Column } from "@/components/analytics/shared/Data_Table";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { get_posted_time, get_video_id } from "@/lib/dashboard/video_age";
import { type Date_Input, format_date, to_date } from "@/lib/format";

type Video_Source<Row> = { get_link: (row: Row) => string; get_date: (row: Row) => Date_Input };

/** A link to the video with the day it was posted, the only thing an export tells about a video besides its link. */
export function video_column<Row>({ get_link, get_date }: Video_Source<Row>): Data_Table_Column<Row> {
  return {
    id: "link",
    header: t("shared.video_header"),
    cell: (row) => {
      const uploaded = get_uploaded(get_link(row), get_date(row));
      return (
        <span className="block">
          <External_Link href={get_link(row)}>{t("shared.video_open")}</External_Link>
          {uploaded !== null && (
            <span className="block text-xs whitespace-nowrap text-muted-foreground">
              {t("shared.video_posted", { date: format_date(uploaded) })}
            </span>
          )}
        </span>
      );
    },
    search_link: (row) => get_video_id(get_link(row)) ?? get_link(row),
  };
}

export function video_csv_columns<Row>({ get_link, get_date }: Video_Source<Row>): Csv_Column<Row>[] {
  return [
    { header: t("shared.csv_link"), value: get_link },
    { header: t("shared.csv_posted"), date: (row) => get_uploaded(get_link(row), get_date(row)) },
  ];
}

/** A link from the export. Anything but a web address ("N/A", or a script) is shown as missing. */
export function External_Link({ href, children }: { href: string; children: string }) {
  if (!/^https?:\/\//i.test(href)) return <Empty_Value label={t("shared.link_missing")} />;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 rounded-sm text-sm whitespace-nowrap text-primary hover:underline pointer-coarse:min-h-6"
    >
      {children}
      <ExternalLink
        aria-hidden
        className="size-3"
      />
    </a>
  );
}

function get_uploaded(link: string, date: Date_Input) {
  const seen = to_date(date);
  return seen && get_posted_time(link, seen.getTime());
}
