"use client";

import { Hash } from "lucide-react";
import Subsection_Heading from "@/components/analytics/shared/Subsection_Heading";
import Link_Button from "@/components/custom/Link_Button";
import { useData_store } from "@/stores/useData_store";

export default function Regular_Hashtags_Section() {
  const your_activity = useData_store((state) => state.your_activity)!;

  const hashtags = your_activity.Hashtag.HashtagList;
  const has_favorite_hashtags = your_activity["Favorite Hashtags"].FavoriteHashtagList.length > 0;

  if (hashtags.length === 0) return null;

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      {has_favorite_hashtags && (
        <Subsection_Heading
          icon={Hash}
          title="All hashtags"
          count={hashtags.length}
        />
      )}
      <div className="flex flex-wrap gap-3">
        {hashtags.map((hashtag, index) => (
          <div
            key={`regular-${index}`}
            className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-muted/50"
          >
            <Hash
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span className="font-medium wrap-anywhere text-foreground">{hashtag.HashtagName}</span>
            <Link_Button
              href={hashtag.HashtagLink}
              show_icon={false}
            >
              View
            </Link_Button>
          </div>
        ))}
      </div>
    </div>
  );
}
