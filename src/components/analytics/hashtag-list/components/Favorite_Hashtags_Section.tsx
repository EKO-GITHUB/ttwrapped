"use client";

import { ExternalLink, Star } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { useData_store } from "@/stores/useData_store";

export default function Favorite_Hashtags_Section() {
  const your_activity = useData_store((state) => state.your_activity)!;

  const favorite_hashtags = unique_favorite_hashtags(your_activity["Favorite Hashtags"].FavoriteHashtagList);

  if (favorite_hashtags.length === 0) return null;

  return (
    <Subsection
      icon={Star}
      title="Favorite hashtags"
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
                <span className="min-w-0 wrap-anywhere">#{hashtag.name}</span>
                <ExternalLink
                  aria-hidden
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              <span className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-md bg-muted px-3 text-sm font-medium text-foreground">
                <Star
                  aria-hidden
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <span className="min-w-0 wrap-anywhere">#{hashtag.name}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </Subsection>
  );
}

function unique_favorite_hashtags(favorites: unknown[]) {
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

  const record = favorite as Record<string, unknown>;
  const name = typeof record.HashtagName === "string" ? record.HashtagName.trim().replace(/^#/, "") : "";
  const link = typeof record.HashtagLink === "string" ? record.HashtagLink.trim() : "";
  return name ? { name, link } : null;
}
