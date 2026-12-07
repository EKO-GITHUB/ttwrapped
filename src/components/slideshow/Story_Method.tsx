import { ReactNode } from "react";
import { describe_gaps } from "@/lib/describe_gaps";
import { Slide_Id } from "@/stores/slide_sources";
import { format_ratio } from "@/stores/story/number_text";
import { SCROLL_TITLES } from "@/stores/story/scroll_title";
import { format_day } from "@/stores/story/story_text";
import { Story_Stats } from "@/stores/story/story_types";
import { USAGE_STUDY } from "@/stores/story/usage_study";
import { useData_store } from "@/stores/useData_store";

const FULL_DATE = { month: "long", day: "numeric", year: "numeric" } as const;

/** How the story's numbers come about, without the parts whose slides aren't in it. */
export function Story_Method({ stats, slide_ids }: { stats: Story_Stats; slide_ids: Slide_Id[] }) {
  const { period, likes } = stats;
  const watch_gaps = useData_store((state) => state.watch_gaps);
  const has_slide = (...ids: Slide_Id[]) => ids.some((id) => slide_ids.includes(id));
  const covered = period.source === "watch" ? "watch history covers" : "likes, saves, comments and messages cover";

  return (
    <details className="rounded-2xl border-3 border-black bg-white">
      <summary className="flex min-h-12 cursor-pointer items-center rounded-2xl px-5 font-bold outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-black focus-visible:outline-solid">
        How these numbers are made
      </summary>
      <div className="grid max-w-[65ch] gap-3 px-5 pb-5">
        <Method title="Dates">
          Everything counts from {format_day(period.start_day, FULL_DATE)} to {format_day(period.end_day, FULL_DATE)},
          the time your {covered}, up to one year. TikTok stores times in UTC; you see them in your current time zone. A
          day starts at 5 AM. Only your oldest heart and comment can be from before. The dashboard counts everything in
          your file, so its totals can be higher.
        </Method>
        {watch_gaps.length > 0 && (
          <Method title="Your files">{describe_gaps(watch_gaps)} The story is about one part without a gap.</Method>
        )}
        {has_slide("feed") && (
          <Method title="Videos">
            TikTok lists every video that came up, also the ones you skipped at once and repeats. That isn&apos;t the
            same as videos watched.
          </Method>
        )}
        {has_slide("time") && (
          <Method title="Time">
            Your file doesn&apos;t say how long you watched. The estimate adds up the gaps between videos, 3 minutes at
            most for each. TikTok&apos;s own screen time can differ.
          </Method>
        )}
        {has_slide("age") && (
          <Method title="Video age">
            A video&apos;s number contains the time it was uploaded. Nothing is looked up online.
          </Method>
        )}
        {has_slide("likes") && likes?.ratio && (
          <Method title="Hearts">
            “{format_ratio(likes.ratio)}” counts each video once, however often it came up, and only likes from the same
            time.
          </Method>
        )}
        {has_slide("crowd") && (
          <Method title="The study">
            {USAGE_STUDY.people} people gave researchers the same file you opened here. A quarter of them had under 41
            videos a day, half under 90, three quarters under about 170. They joined in early 2022, after a tweet or an
            ad, and were paid, so they don&apos;t stand for everybody.{" "}
            <a
              href={USAGE_STUDY.link}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline underline-offset-4"
            >
              Read the study
            </a>
          </Method>
        )}
        <Method title="Creators and sounds">
          TikTok&apos;s file lists the videos in your feed by number, without who made them or what they were about.
          Looking them up would mean telling someone what came up in your feed, so TTWrapped doesn&apos;t.
        </Method>
        {has_slide("title") && (
          <Method title="Scroll title">
            Every habit has fixed limits: a heart for 1 in 10 videos is three bars for “Generous with hearts”, 4 in 10
            is five. So the bars say how far you go, not whether others go further. Every two habits have their own
            title, {Object.keys(SCROLL_TITLES).length} in all, and your two strongest decide which one is yours. How
            much you watch and when don&apos;t count.
          </Method>
        )}
        <Method title="Scroll animal">It belongs to what stands out most in your file.</Method>
      </div>
    </details>
  );
}

function Method({ title, children }: { title: string; children: ReactNode }) {
  return (
    <p>
      <strong>{title}.</strong> {children}
    </p>
  );
}
