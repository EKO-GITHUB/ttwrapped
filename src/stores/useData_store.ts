import { create } from "zustand";
import { forget_file_request } from "@/lib/file_request";
import { is_shared, share_habits } from "@/lib/habit_counts/share_habits";
import { can_retry_report, is_report_answered, send_report } from "@/lib/schema_report/send_report";
import { TikTok_Data } from "@/types/TikTok_Data_Schema";
import { build_state } from "./build_state";
import { section_configs } from "./constants";
import { initial_state } from "./initial_state";
import { join_exports } from "./join_exports";
import { describe_load_error, file_errors, name_file_in_error } from "./load_error";
import { parse_files } from "./parse_file";
import { Subsection_Ref, did_subsection_fall_back } from "./schema_drift";
import { STAT_SLIDE_SUBSECTIONS } from "./slide_sources";
import { App_State, Upload_Phase, UseData_store } from "./types";
import { validate_sections } from "./validate_sections";

export const useData_store = create<UseData_store>((set, get) => ({
  ...initial_state,

  handle_file_load: async (files) => {
    const enter_phase = async (upload_phase: Upload_Phase) => {
      set({ upload_phase });
      await wait_for_paint();
    };

    set({ is_loading: true, error: null, upload_phase: "reading" });

    try {
      const parsed = await parse_files(await files, enter_phase);
      await enter_phase("checking");
      const exports = parsed.map(({ data, format, only_file, name, has_unknown_files }) => {
        const sections = validate_sections(data, format);
        const is_lost = (ref: Subsection_Ref) => did_subsection_fall_back(sections.schema_issues, ref);
        if (only_file && STAT_SLIDE_SUBSECTIONS.every(is_lost)) throw file_errors.txt_without_story(only_file);
        if (section_configs.every(({ key }) => !sections[`${key}_is_valid`])) {
          throw name ? name_file_in_error(file_errors.other_json(), name) : file_errors.other_json();
        }
        return { sections, format, has_unknown_files };
      });
      const { sections, format, watch_gaps, has_unknown_files } = join_exports(exports);

      set({ ...build_state(sections, watch_gaps), export_format: format, has_unknown_files, is_demo_mode: false });
      forget_file_request();
    } catch (error) {
      set({ ...without_loading, error: describe_load_error(error) });
    }
  },

  load_demo_data: async () => {
    set({ is_loading: true, error: null });

    await new Promise((resolve) => setTimeout(resolve, 0));

    try {
      const { generate_demo_data } = await import("@/demo_data_generator/generate_demo_data");
      const demo_data: TikTok_Data = generate_demo_data();
      const section_state = validate_sections(demo_data);

      set({
        ...build_state(section_state),
        export_format: "json",
        has_unknown_files: false,
        is_demo_mode: true,
      });
    } catch (error) {
      set({ ...without_loading, error: describe_load_error(error, "demo") });
    }
  },

  go_to_slideshow: () => set({ view_state: "slideshow" }),
  finish_story: () => set({ view_state: "complete", was_story_closed: false }),
  close_story: () => set({ view_state: "complete", was_story_closed: true }),
  go_to_dashboard: () => set({ view_state: "dashboard" }),
  go_to_results: () =>
    set({ view_state: get().slide_ids.length > 0 ? "complete" : "slideshow", was_story_closed: false }),
  go_home: () => set({ view_state: "upload", error: null }),
  show_view: (view_state) => set({ view_state, error: null }),

  reset: () => set({ ...initial_state, friend: get().friend }),
  set_friend: (friend) => set({ friend, is_friend_link_damaged: friend === null }),

  set_guess: (id, guess) => set({ guesses: { ...get().guesses, [id]: guess } }),
  set_uncovered: (id, is_uncovered) =>
    set(({ uncovered_slides }) => {
      const others = uncovered_slides.filter((other) => other !== id);
      return is_uncovered ? { uncovered_slides: [...others, id] } : { uncovered_slides: others, keeps_covered: true };
    }),
  set_shows_name: (shows_name) => set({ shows_name }),
  pick_character: (picked_character) => set({ picked_character }),
  set_card_facts: (kind, facts) => set({ card_facts: { ...get().card_facts, [kind]: facts } }),

  send_schema_report: async (report) => {
    const { schema_issues, schema_report_status, schema_report_result, is_demo_mode, export_format } = get();
    const is_retry = schema_report_status === "failed" && can_retry_report(schema_report_result);
    if (
      is_demo_mode ||
      export_format !== "json" ||
      !report.items.length ||
      (schema_report_status !== "idle" && !is_retry)
    )
      return;

    set({ schema_report_status: "sending", schema_report_result: null });
    const outcome = await send_report(report, is_retry);

    // A new upload, the demo or a reset replaced the issues while sending: this outcome belongs to the old upload.
    if (get().schema_issues !== schema_issues) return;
    set({ schema_report_status: is_report_answered(outcome) ? "sent" : "failed", schema_report_result: outcome });
  },

  share_habits: async (share) => {
    const { story_stats, habit_share_outcome, is_demo_mode } = get();
    if (is_demo_mode || habit_share_outcome === "sending" || is_shared(habit_share_outcome)) return;

    set({ habit_share_outcome: "sending" });
    const outcome = await share_habits(share);
    // As above: another file may be open by now.
    if (get().story_stats === story_stats) set({ habit_share_outcome: outcome });
  },
}));

/** After an error, results that were already open stay open. */
const without_loading = { is_loading: false, upload_phase: null, view_state: "upload" } as const;

/** Also true for an export without anything for a story. */
export function has_results({ schema_issues, story_stats }: Pick<App_State, "schema_issues" | "story_stats">) {
  return schema_issues.length > 0 || story_stats !== null;
}

export type { Data_Section_Key } from "./types";

function wait_for_paint() {
  return new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame !== "function") {
      setTimeout(resolve, 0);
      return;
    }
    requestAnimationFrame(() => setTimeout(resolve, 0));
    setTimeout(resolve, 100);
  });
}
