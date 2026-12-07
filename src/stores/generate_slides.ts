import { Schema_Issue, did_subsection_fall_back } from "@/stores/schema_drift";
import { STAT_SLIDE_SOURCES, Slide_Id, Stat_Slide_Id, is_slide_lost } from "@/stores/slide_sources";
import { MIN_SHARE_DATED } from "@/stores/story/habit_values";
import { round_minutes } from "@/stores/story/number_text";
import { find_scroll_title } from "@/stores/story/scroll_title";
import { get_comment_facts, has_favorite_emoji } from "@/stores/story/slide_copy";
import { Story_Stats } from "@/stores/story/story_types";
import { get_study_place } from "@/stores/story/usage_study";

/** Below these, a slide would state a number that says nothing or could change with a single video. */
const HAS_ENOUGH: Record<Exclude<Stat_Slide_Id, "character">, (stats: Story_Stats) => boolean> = {
  feed: ({ watch }) => watch !== null && watch.count >= 20,
  age: ({ watch }) => watch !== null && watch.age.dated >= 20 && watch.age.share_dated >= MIN_SHARE_DATED,
  comments: ({ comments, period }) =>
    comments !== null &&
    (has_favorite_emoji(comments) || (comments.count >= 20 && get_comment_facts(comments, period).length > 0)),
  time: ({ watch }) =>
    watch !== null && round_minutes(watch.minutes_per_day) >= 5 && watch.total_hours >= 1 && watch.days_opened >= 7,
  searches: ({ searches }) => searches !== null && searches.count >= 10 && (searches.top[0]?.days ?? 0) >= 2,
  likes: ({ likes, watch }) => {
    if (!likes) return false;
    return watch ? watch.count >= 20 && (likes.ratio ?? 0) >= 1 : likes.count >= 20;
  },
  again: ({ watch }) => watch !== null && watch.comeback !== null,
  hours: ({ watch }) => watch !== null && watch.count >= 20 && watch.days_opened >= 3,
  days: ({ watch, period }) => watch !== null && period.days >= 28 && watch.days_opened >= 7,
  crowd: (stats) => get_study_place(stats) !== null,
  title: (stats) => find_scroll_title(stats) !== null,
  day: ({ watch }) =>
    watch !== null && watch.days_opened >= 3 && watch.busiest_day.times.length >= 5 && !watch.busiest_day.is_tied,
  chats: ({ chats }) => chats !== null && (chats.videos_received + chats.videos_sent >= 20 || chats.messages >= 40),
};

/**
 * The story's slides: a cover, every stat slide whose data could be read and is enough, and the character. One slide
 * between cover and character is enough for a story; without any, there are no slides.
 */
export function generate_slides(schema_issues: Schema_Issue[], stats: Story_Stats): Slide_Id[] {
  const slides = STAT_SLIDE_SOURCES.filter(
    (slide) =>
      !is_slide_lost(slide, (ref) => did_subsection_fall_back(schema_issues, ref)) &&
      (slide.id === "character" || HAS_ENOUGH[slide.id](stats)),
  ).map((slide) => slide.id);

  return slides.some((id) => id !== "character") ? ["cover", ...slides] : [];
}
