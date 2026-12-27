"use client";

import { ExternalLink, Star } from "lucide-react";
import Save_Csv_Button from "@/components/analytics/shared/Save_Csv_Button";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { t } from "@/i18n/texts";
import { type Favorite_Hashtag, get_hashtag_key, unique_favorite_hashtags } from "@/lib/dashboard/hashtags";
import { format_date } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import { hashtag_csv_columns } from "./Regular_Hashtags_Section";

export default function Favorite_Hashtags_Section() {
  const your_activity = useData_store((state) => state.your_activity)!;

  const favorite_hashtags = unique_favorite_hashtags(
    your_activity["Favorite Hashtags"].FavoriteHashtagList,
    your_activity.Hashtag.HashtagList,
  );

  if (favorite_hashtags.length === 0) return null;

  return (
    <Subsection
      icon={Star}
      title={t("activity.hashtags_favorites")}
      count={favorite_hashtags.length}
    >
      <ul className="flex flex-wrap gap-2">
        {favorite_hashtags.map((hashtag) => (
          <li
            key={get_hashtag_key(hashtag)}
            className="min-w-0"
          >
            {hashtag.link ? (
              <a
                href={hashtag.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted pointer-coarse:min-h-11"
              >
                <Star
                  aria-hidden
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <bdi className="min-w-0 wrap-anywhere">{get_label(hashtag)}</bdi>
                <ExternalLink
                  aria-hidden
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <span className="sr-only">{t("page.opens_in_new_tab")}</span>
              </a>
            ) : (
              <span className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-md bg-muted px-3 text-sm font-medium text-foreground">
                <Star
                  aria-hidden
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <bdi className="min-w-0 wrap-anywhere">{get_label(hashtag)}</bdi>
              </span>
            )}
          </li>
        ))}
      </ul>
      <div>
        <Save_Csv_Button
          file={{ file_name: "tiktok_favorite_hashtags", columns: hashtag_csv_columns }}
          list_name={t("activity.hashtags_favorites")}
          get_rows={() => favorite_hashtags}
        />
      </div>
    </Subsection>
  );
}

function get_label({ name, saved }: Favorite_Hashtag) {
  if (name) return `#${name}`;
  if (saved === null) return t("activity.hashtags_csv_hashtag");
  return t("activity.hashtags_saved_on", { date: format_date(saved) });
}
