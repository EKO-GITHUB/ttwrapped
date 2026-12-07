import { section_configs } from "@/stores/constants";
import { Subsection_Ref, did_subsection_fall_back, is_not_exported } from "@/stores/schema_drift";
import type { Validated_Sections } from "@/stores/types";

/** True when the file has none of the subsections. One that couldn't be read isn't absent: it is shown with the reason. */
export function is_absent(reads: readonly Subsection_Ref[], sections: Validated_Sections) {
  return reads.every((ref) => {
    if (is_not_exported(sections.schema_issues, ref)) return true;
    const key = section_configs.find(({ data_key }) => data_key === ref.section)?.key;
    const data: Record<string, unknown> | null = key ? sections[key] : null;
    return data ? data[ref.subsection] === undefined : !did_subsection_fall_back(sections.schema_issues, ref);
  });
}
