"use client";

import { ExternalLink, Hash } from "lucide-react";
import { useId } from "react";
import Save_Csv_Button from "@/components/analytics/shared/Save_Csv_Button";
import Subsection_Heading from "@/components/analytics/shared/Subsection_Heading";
import { t } from "@/i18n/texts";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { useData_store } from "@/stores/useData_store";
import type { Your_Activity } from "@/types/App_Data_Schema";

export default function Regular_Hashtags_Section() {
  const heading_id = useId();
  const your_activity = useData_store((state) => state.your_activity)!;

  const hashtags = unique_hashtags(your_activity.Hashtag.HashtagList);
  const has_favorite_hashtags = your_activity["Favorite Hashtags"].FavoriteHashtagList.length > 0;

  if (hashtags.length === 0) return null;

  return (
    <section
      aria-labelledby={has_favorite_hashtags ? heading_id : undefined}
      className="grid min-w-0 grid-cols-1 gap-3"
    >
      {has_favorite_hashtags && (
        <Subsection_Heading
          id={heading_id}
          icon={Hash}
          title={t("activity.hashtags_all")}
          count={hashtags.length}
        />
      )}
      <ul className="flex flex-wrap gap-2">
        {hashtags.map((hashtag) => (
          <li
            key={hashtag.name}
            className="min-w-0"
          >
            {hashtag.link ? (
              <a
                href={hashtag.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 max-w-full items-center gap-1 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted pointer-coarse:min-h-11"
              >
                <bdi className="min-w-0 wrap-anywhere">#{hashtag.name}</bdi>
                <ExternalLink
                  aria-hidden
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <span className="sr-only">{t("page.opens_in_new_tab")}</span>
              </a>
            ) : (
              <span className="inline-flex min-h-9 max-w-full items-center rounded-md bg-muted px-3 text-sm font-medium wrap-anywhere text-foreground">
                <bdi>#{hashtag.name}</bdi>
              </span>
            )}
          </li>
        ))}
      </ul>
      <div>
        <Save_Csv_Button
          file={{ file_name: "tiktok_hashtags", columns: hashtag_csv_columns }}
          list_name={t("activity.hashtags_title")}
          get_rows={() => hashtags}
        />
      </div>
    </section>
  );
}

export const hashtag_csv_columns: Csv_Column<{ name: string; link: string }>[] = [
  { header: t("activity.hashtags_csv_hashtag"), value: (row) => row.name },
  { header: t("shared.csv_link"), value: (row) => row.link },
];

export function unique_hashtags(hashtags: Your_Activity["Hashtag"]["HashtagList"]) {
  const by_name = new Map<string, { name: string; link: string }>();
  for (const hashtag of hashtags) {
    const name = hashtag.HashtagName.trim().replace(/^#/, "");
    if (!name || by_name.has(name)) continue;
    by_name.set(name, { name, link: hashtag.HashtagLink.trim() });
  }
  return Array.from(by_name.values());
}
