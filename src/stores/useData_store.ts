import { create } from "zustand";
import { can_retry_report, is_report_answered, send_report } from "@/lib/schema_report/send_report";
import { TikTok_Data } from "@/types/TikTok_Data_Schema";
import { build_state } from "./build_state";
import { section_configs } from "./constants";
import { generate_slides } from "./generate_slides";
import { initial_state } from "./initial_state";
import { parse_file } from "./parse_file";
import { did_subsection_fall_back } from "./schema_drift";
import { App_State, Upload_Phase, UseData_store } from "./types";
import { validate_sections } from "./validate_sections";

export const useData_store = create<UseData_store>((set, get) => ({
  ...initial_state,

  set_error: (error) => set({ error }),
  set_view_state: (state) => set({ view_state: state }),
  set_is_loading: (is_loading) => set({ is_loading }),

  handle_file_load: async (file) => {
    if (!file) return;

    const enter_phase = async (upload_phase: Upload_Phase) => {
      set({ upload_phase });
      await wait_for_paint();
    };

    set({ is_loading: true, error: null, upload_phase: "reading" });

    try {
      const parsed_data = await parse_file(file, enter_phase);
      await enter_phase("checking");
      const section_state = validate_sections(parsed_data);

      set({
        ...build_state(section_state),
        slides: generate_slides(section_state.schema_issues),
        is_demo_mode: false,
      });
    } catch (err) {
      const error_message = err instanceof Error ? err.message : "An unknown error occurred";
      set({ ...initial_state, error: error_message });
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
        slides: generate_slides(section_state.schema_issues),
        is_demo_mode: true,
      });
    } catch (err) {
      const error_message =
        err instanceof Error
          ? `Failed to load demo: ${err.message}`
          : "Demo data could not be loaded. Please try uploading your own data.";
      set({ ...initial_state, error: error_message });
    }
  },

  handle_error: (error) => set({ ...initial_state, error }),

  go_to_slideshow: () => set({ view_state: "slideshow" }),
  go_to_complete: () => set({ view_state: "complete" }),
  go_to_dashboard: () => set({ view_state: "dashboard" }),

  reset: () => set(initial_state),

  get_is_all_valid: () => {
    const state = get();
    return section_configs.every((config) => {
      const is_valid_key = `${config.key}_is_valid` as keyof App_State;
      return state[is_valid_key] as boolean;
    });
  },

  get_validation_summary: () => {
    const state = get();
    const valid_count = section_configs.filter((config) => {
      const is_valid_key = `${config.key}_is_valid` as keyof App_State;
      return state[is_valid_key] as boolean;
    }).length;
    const total = section_configs.length;
    return {
      valid_count,
      invalid_count: total - valid_count,
      total,
    };
  },

  get_did_subsection_fall_back: (ref) => did_subsection_fall_back(get().schema_issues, ref),

  set_is_exporting: (is_exporting) => set({ is_exporting }),

  send_schema_report: async (report) => {
    const { schema_issues, schema_report_status, schema_report_result, is_demo_mode } = get();
    const is_retry = schema_report_status === "failed" && can_retry_report(schema_report_result);
    if (is_demo_mode || !report.items.length || (schema_report_status !== "idle" && !is_retry)) return;

    set({ schema_report_status: "sending", schema_report_result: null });
    const outcome = await send_report(report, is_retry);

    // A new upload, the demo or a reset replaced the issues while sending: this outcome belongs to the old upload.
    if (get().schema_issues !== schema_issues) return;
    set({ schema_report_status: is_report_answered(outcome) ? "sent" : "failed", schema_report_result: outcome });
  },
}));

export type { Data_Section_Key, All_Stats } from "./types";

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
