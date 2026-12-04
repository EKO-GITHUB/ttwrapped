import { calculate_stats } from "./calculate_stats";
import { App_State, Validated_Sections } from "./types";

export function build_state(section_state: Validated_Sections): Partial<App_State> {
  const stats = calculate_stats(section_state);

  return {
    stats,
    error: null,
    view_state: "slideshow",
    is_loading: false,
    upload_phase: null,
    schema_report_status: "idle",
    schema_report_result: null,
    ...section_state,
  } satisfies Partial<App_State>;
}
