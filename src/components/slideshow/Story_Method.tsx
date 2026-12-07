import { ReactNode } from "react";
import { t, t_rich } from "@/i18n/texts";
import { describe_gaps } from "@/lib/describe_gaps";
import { format_hour } from "@/lib/format";
import { Slide_Id } from "@/stores/slide_sources";
import { DAY_STARTS_AT } from "@/stores/story/calculate_story_stats";
import { HABIT_TOTALS } from "@/stores/story/compare_habits";
import { format_ratio } from "@/stores/story/number_text";
import { TITLE_IDS } from "@/stores/story/scroll_title";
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

  return (
    <details className="rounded-2xl border-3 border-black bg-white">
      <summary className="flex min-h-12 cursor-pointer items-center rounded-2xl px-5 py-2 font-bold outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-black focus-visible:outline-solid">
        {t("cards.method_heading")}
      </summary>
      <div className="grid max-w-[65ch] gap-3 px-5 pb-5">
        <p>
          {t_rich("cards.method_dates", {
            strong,
            source: period.source,
            start: format_day(period.start_day, FULL_DATE),
            end: format_day(period.end_day, FULL_DATE),
            day_start: format_hour(DAY_STARTS_AT),
          })}
        </p>
        {watch_gaps.length > 0 && <p>{t_rich("cards.method_files", { strong, gaps: describe_gaps(watch_gaps) })}</p>}
        {has_slide("feed") && <p>{t_rich("cards.method_videos", { strong })}</p>}
        {has_slide("time") && <p>{t_rich("cards.method_time", { strong })}</p>}
        {has_slide("age") && <p>{t_rich("cards.method_age", { strong })}</p>}
        {has_slide("likes") && likes?.ratio && (
          <p>{t_rich("cards.method_hearts", { strong, ratio: format_ratio(likes.ratio) })}</p>
        )}
        {has_slide("crowd") && (
          <p>{t_rich("cards.method_study", { strong, people: USAGE_STUDY.people, link: render_study_link })}</p>
        )}
        <p>{t_rich("cards.method_creators", { strong })}</p>
        {has_slide("title") && (
          <p>
            {HABIT_TOTALS.counts
              ? t_rich("cards.method_scroll_title_compared", {
                  strong,
                  people: HABIT_TOTALS.people,
                  titles: TITLE_IDS.length,
                })
              : t_rich("cards.method_scroll_title", {
                  strong,
                  phrase: t("story.koala_phrase"),
                  titles: TITLE_IDS.length,
                })}
          </p>
        )}
        <p>{t_rich("cards.method_scroll_animal", { strong })}</p>
      </div>
    </details>
  );
}

function strong(children: ReactNode) {
  return <strong>{children}</strong>;
}

function render_study_link(children: ReactNode) {
  return (
    <a
      href={USAGE_STUDY.link}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium underline underline-offset-4"
    >
      {children}
    </a>
  );
}
