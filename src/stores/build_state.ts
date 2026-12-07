import { generate_slides } from "./generate_slides";
import { initial_state } from "./initial_state";
import { calculate_story_stats } from "./story/calculate_story_stats";
import { get_habit_steps } from "./story/habit_steps";
import { is_short_story } from "./story/slide_copy";
import type { Story_Stats } from "./story/story_types";
import { App_State, Validated_Sections, Watch_Gap } from "./types";

export function build_state(section_state: Validated_Sections, watch_gaps: Watch_Gap[] = []): Partial<App_State> {
  const story_stats = calculate_best_part(section_state, watch_gaps);

  return {
    story_stats,
    slide_ids: story_stats ? generate_slides(section_state.schema_issues, story_stats) : [],
    time_guess: initial_state.time_guess,
    uncovered_slides: initial_state.uncovered_slides,
    keeps_covered: initial_state.keeps_covered,
    shows_name: initial_state.shows_name,
    picked_character: initial_state.picked_character,
    card_facts: initial_state.card_facts,
    was_story_closed: initial_state.was_story_closed,
    watch_gaps,
    error: null,
    view_state: "slideshow",
    is_loading: false,
    upload_phase: null,
    schema_report_status: "idle",
    schema_report_result: null,
    habit_steps: story_stats && get_habit_steps(story_stats, section_state),
    habit_share_outcome: null,
    ...section_state,
  } satisfies Partial<App_State>;
}

/** The newest part of a watch history with gaps that isn't too short for a whole story, or the one with the most videos. */
function calculate_best_part(sections: Validated_Sections, watch_gaps: Watch_Gap[]) {
  let best: Story_Stats | null = null;
  let last = Infinity;
  for (const gap of [...watch_gaps, null]) {
    const stats = calculate_story_stats(sections, Date.now(), { first: gap?.first_after ?? -Infinity, last });
    if (stats?.watch && !is_short_story(stats.watch)) return stats;
    if (!best || (stats?.watch?.count ?? 0) > (best.watch?.count ?? 0)) best = stats;
    last = gap?.last_before ?? last;
  }
  return best;
}
