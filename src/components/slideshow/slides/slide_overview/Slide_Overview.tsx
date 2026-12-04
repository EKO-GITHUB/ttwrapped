"use client";

import { Slide_Entrance, Slide_Footnote, Slide_Label, slide_type } from "@/components/slideshow/Slide_Text";
import { get_profile_definition } from "@/components/slideshow/slides/slide_overview/get_profile_definition";
import { format_compact, format_count } from "@/lib/format";
import { cn } from "@/lib/utils";
import { type Profile_Level, calculate_user_profile } from "@/stores/calculate_user_profile";
import { useData_store } from "@/stores/useData_store";

const LEVEL_LABELS = { low: "Low", medium: "Medium", high: "High" } as const;

type Dimension = { label: string; level: Profile_Level; stat: string };

/**
 * The recap and the story's last slide: the profile type, its description, and the four dimensions behind it, each with
 * its level in words and the number that drives it. Sized to fit a 360×640 phone.
 */
export function Slide_Overview() {
  const stats = useData_store((state) => state.stats);
  const post = useData_store((state) => state.post);

  if (!stats) return null;

  const hours_watched = stats.watch.total_watch_time_hours;
  const likes = stats.like_count;
  const comments = stats.comment_count;
  const favorites = stats.favorite_count;
  const shares = stats.share_count;
  const posts = post?.Posts?.VideoList?.length ?? 0;

  const profile_metrics = calculate_user_profile(
    hours_watched,
    stats.watch.total_videos,
    likes,
    comments,
    favorites,
    shares,
    posts,
  );
  const profile_definition = get_profile_definition(profile_metrics.combination_key);

  const dimensions: Dimension[] = [
    {
      label: "Consumption",
      level: profile_metrics.consumption,
      stat: `${format_count(Math.round(hours_watched))} hours`,
    },
    {
      label: "Engagement",
      level: profile_metrics.engagement,
      stat: `${format_compact(likes + comments + favorites)} interactions`,
    },
    { label: "Sharing", level: profile_metrics.sharing, stat: `${format_compact(shares)} shares` },
    { label: "Creation", level: profile_metrics.creation, stat: `${format_compact(posts)} posts` },
  ];

  return (
    <>
      <Slide_Label>Your Year in Review</Slide_Label>

      <Slide_Entrance
        as="div"
        from="scale"
        delay={0.25}
        className="flex items-center gap-3 text-left"
      >
        {profile_definition.profile_image && (
          <img
            src={profile_definition.profile_image}
            alt=""
            width={64}
            height={64}
            className="size-16 shrink-0 rounded-full bg-black/40"
          />
        )}
        <p className={cn("font-bold", slide_type.context)}>{profile_definition.profile_name}</p>
      </Slide_Entrance>

      <Slide_Footnote
        delay={0.5}
        className="mt-3"
      >
        {profile_definition.profile_description}
      </Slide_Footnote>

      <Slide_Entrance
        as="dl"
        delay={0.8}
        className="mt-4 grid w-full max-w-sm grid-cols-2 gap-3 text-left"
      >
        {dimensions.map((dimension) => (
          <div
            key={dimension.label}
            className="rounded-xl bg-black/50 px-3 py-2"
          >
            <dt className={slide_type.body}>{dimension.label}</dt>
            <dd className={cn("font-bold", slide_type.context)}>{LEVEL_LABELS[dimension.level]}</dd>
            <dd className={cn("tabular-nums", slide_type.body)}>{dimension.stat}</dd>
          </div>
        ))}
      </Slide_Entrance>
    </>
  );
}
