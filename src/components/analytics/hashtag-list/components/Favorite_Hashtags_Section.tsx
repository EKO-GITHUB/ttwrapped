"use client";

import { Hash, Star } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { useData_store } from "@/stores/useData_store";

export default function Favorite_Hashtags_Section() {
  const your_activity = useData_store((state) => state.your_activity)!;

  const favorite_hashtags = your_activity["Favorite Hashtags"].FavoriteHashtagList;
  const all_favorite_hashtags_as_string = favorite_hashtags.map((hashtag) => hashtag as string);

  if (all_favorite_hashtags_as_string.length === 0) return null;

  return (
    <Subsection
      icon={Star}
      title="Favorite hashtags"
      count={all_favorite_hashtags_as_string.length}
    >
      <div className="flex flex-wrap gap-3">
        {all_favorite_hashtags_as_string.map((hashtag, index) => (
          <div
            key={`favorite-${index}`}
            className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card p-3"
          >
            <Hash
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span className="font-medium wrap-anywhere text-foreground">{hashtag}</span>
          </div>
        ))}
      </div>
    </Subsection>
  );
}
