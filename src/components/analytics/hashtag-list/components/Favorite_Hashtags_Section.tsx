"use client";

import { ExternalLink, Star } from "lucide-react";
import Save_Csv_Button from "@/components/analytics/shared/Save_Csv_Button";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { t } from "@/i18n/texts";
import { get_web_address } from "@/lib/given_text";
import { to_loose_name } from "@/stores/read_value";
import { useData_store } from "@/stores/useData_store";
import { hashtag_csv_columns } from "./Regular_Hashtags_Section";

export default function Favorite_Hashtags_Section() {
  const your_activity = useData_store((state) => state.your_activity)!;

  const favorite_hashtags = unique_favorite_hashtags(your_activity["Favorite Hashtags"].FavoriteHashtagList);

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
            key={hashtag.name}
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
                <bdi className="min-w-0 wrap-anywhere">#{hashtag.name}</bdi>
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
                <bdi className="min-w-0 wrap-anywhere">#{hashtag.name}</bdi>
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

/** TikTok gives a favorite hashtag by its name, or only by its link: "https://www.tiktok.com/tag/moss". */
export function unique_favorite_hashtags(favorites: unknown[]) {
  const by_name = new Map<string, { name: string; link: string }>();
  for (const favorite of favorites) {
    const hashtag = read_favorite_hashtag(favorite);
    if (!hashtag || by_name.has(hashtag.name)) continue;
    by_name.set(hashtag.name, hashtag);
  }
  return Array.from(by_name.values());
}

function read_favorite_hashtag(favorite: unknown) {
  if (typeof favorite === "string") {
    const name = favorite.trim().replace(/^#/, "");
    return name ? { name, link: "" } : null;
  }
  if (!favorite || typeof favorite !== "object") return null;

  const texts = new Map<string, string>();
  for (const [key, value] of Object.entries(favorite)) {
    if (typeof value === "string") texts.set(to_loose_name(key), value.trim());
  }
  const link = get_web_address(texts.get("hashtaglink") ?? texts.get("link"));
  const name = texts.get("hashtagname")?.replace(/^#/, "") || get_name_in_link(link);
  return name ? { name, link } : null;
}

function get_name_in_link(link: string) {
  const name = /\/tag\/([^/?#]+)/.exec(link)?.[1] ?? "";
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}
