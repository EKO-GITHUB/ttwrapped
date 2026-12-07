import { format_shape_lines } from "@/lib/schema_report/render_rows";
import { Loss, MAX_SCHEMA_ISSUES, Schema_Issue } from "@/stores/schema_drift";
import { validate_sections } from "@/stores/validate_sections";
import {
  SCHEMA_SAMPLES_DIR,
  get_error_message,
  get_no_samples_message,
  list_schema_samples,
  read_schema_sample,
} from "./read_schema_samples";

type File_Status = "ok" | "new_content_only" | "drift" | "unreadable";

type File_Report = {
  file: string;
  status: File_Status;
  error: string | null;
  missing_sections: Schema_Issue[];
  mismatches: Mismatch_Issue[];
  found_elsewhere: Found_Elsewhere_Issue[];
  empty_subsections: Schema_Issue[];
  unknown_keys: Unknown_Key_Issue[];
  undescribed: Undescribed_Issue[];
  may_be_capped: boolean;
};

type Found_Elsewhere_Issue = Extract<Schema_Issue, { kind: "found_elsewhere" }>;

type Unknown_Key_Issue = Extract<Schema_Issue, { kind: "unknown_key" }>;

type Mismatch_Issue = Extract<Schema_Issue, { kind: "invalid_subsection" }>;

type Undescribed_Issue = Extract<Schema_Issue, { kind: "undescribed" }>;

type Check_Summary = { files: number } & Record<File_Status, number>;

const STATUS_LABELS: Record<File_Status, string> = {
  ok: "OK",
  new_content_only: "NEW CONTENT",
  drift: "SCHEMA DRIFT",
  unreadable: "UNREADABLE",
};

const LOSS_LABELS: Record<Loss, string> = {
  all: "the app shows nothing of this subsection",
  some: "the app shows this subsection in part",
  none: "the app isn't affected",
};

const is_json_output = process.argv.slice(2).includes("--json");

check_schema()
  .then((exit_code) => {
    process.exitCode = exit_code;
  })
  .catch((error: unknown) => {
    console.error(`schema:check failed: ${get_error_message(error)}`);
    process.exitCode = 1;
  });

/**
 * Checks every export in schema_samples/ against the app's schema with the same validation the app runs.
 * Prints only normalized paths and type names, never values. Exit code 1 when any export has missing sections,
 * subsections that don't match the schema or cannot be read; empty subsections, unknown keys and contents the schema
 * doesn't describe are listed but do not fail the check.
 */
async function check_schema(): Promise<number> {
  const files = await list_schema_samples();

  if (!files?.length) {
    const message = get_no_samples_message(files);
    if (is_json_output) print_json_report([], message);
    else console.log(message);
    return 0;
  }

  if (!is_json_output) {
    console.log(
      `Checking ${files.length} export(s) in ${SCHEMA_SAMPLES_DIR}/ against src/types/TikTok_Data_Schema.ts\n`,
    );
  }

  const reports: File_Report[] = [];
  for (const file of files) {
    const report = await check_file(file);
    reports.push(report);
    if (!is_json_output) print_file_report(report);
  }

  if (is_json_output) print_json_report(reports, null);
  else print_summary(reports);

  return has_failed(reports) ? 1 : 0;
}

async function check_file(file: string): Promise<File_Report> {
  let data: unknown;
  try {
    data = await read_schema_sample(file);
  } catch (error) {
    return {
      file,
      status: "unreadable",
      error: get_error_message(error),
      missing_sections: [],
      mismatches: [],
      found_elsewhere: [],
      empty_subsections: [],
      unknown_keys: [],
      undescribed: [],
      may_be_capped: false,
    };
  }

  const issues = validate_sections(data).schema_issues;
  const missing_sections = issues.filter((issue) => issue.kind === "missing_section");
  const mismatches = issues.flatMap((issue) => (issue.kind === "invalid_subsection" ? [issue] : []));
  const found_elsewhere = issues.flatMap((issue) => (issue.kind === "found_elsewhere" ? [issue] : []));
  const empty_subsections = issues.filter((issue) => issue.kind === "empty_subsection");
  const unknown_keys = issues.flatMap((issue) => (issue.kind === "unknown_key" ? [issue] : []));
  const undescribed = issues.flatMap((issue) => (issue.kind === "undescribed" ? [issue] : []));

  return {
    file,
    status: get_status(missing_sections.length + mismatches.length, unknown_keys.length + undescribed.length),
    error: null,
    missing_sections,
    mismatches,
    found_elsewhere,
    empty_subsections,
    unknown_keys,
    undescribed,
    may_be_capped: issues.length >= MAX_SCHEMA_ISSUES,
  };
}

function get_status(drift_count: number, new_content_count: number): File_Status {
  if (drift_count > 0) return "drift";
  if (new_content_count > 0) return "new_content_only";
  return "ok";
}

function has_failed(reports: File_Report[]): boolean {
  return reports.some((report) => report.status === "drift" || report.status === "unreadable");
}

function summarize(reports: File_Report[]): Check_Summary {
  const summary: Check_Summary = { files: reports.length, ok: 0, new_content_only: 0, drift: 0, unreadable: 0 };
  reports.forEach((report) => summary[report.status]++);
  return summary;
}

function print_json_report(reports: File_Report[], message: string | null) {
  const report = {
    samples_dir: SCHEMA_SAMPLES_DIR,
    passed: !has_failed(reports),
    summary: summarize(reports),
    files: reports,
    ...(message ? { message } : {}),
  };
  console.log(JSON.stringify(report, null, 2));
}

function print_file_report(report: File_Report) {
  console.log(`[${STATUS_LABELS[report.status]}] ${report.file}`);

  if (report.status === "unreadable") console.log(`  Could not read: ${report.error}`);
  if (report.status === "ok") console.log("  Matches the schema.");

  if (report.missing_sections.length > 0) {
    console.log(`  Missing sections (${report.missing_sections.length}):`);
    report.missing_sections.forEach((issue) => console.log(`    ${issue.section}: ${format_types(issue)}`));
  }

  if (report.mismatches.length > 0) {
    const areas = group_by_subsection(report.mismatches);
    console.log(`  Subsections that don't match the schema (${areas.size}):`);
    areas.forEach((issues, area) => {
      console.log(`    ${area}`);
      issues.forEach((issue) => {
        const share = issue.share ? ` in ${issue.share} item${issue.share === "some" ? "s" : ""}` : "";
        console.log(
          `      ${format_path(issue.path.slice(1)) || "(whole subsection)"}: ${format_types(issue)}${share} (${LOSS_LABELS[issue.loss]})`,
        );
        print_shape(issue, "        ");
      });
    });
  }

  if (report.found_elsewhere.length > 0) {
    console.log(
      `  Found elsewhere (${report.found_elsewhere.length}); if TikTok moved them, add the place to ` +
        "newer_layout_locations in src/stores/constants.ts:",
    );
    report.found_elsewhere.forEach((issue) => {
      const place = issue.found_in === null ? "at the top level" : `under ${issue.found_in}`;
      const fit = issue.fits ? "matches the schema" : `doesn't match the schema (${format_types(issue)})`;
      console.log(`    ${format_path([issue.section, ...issue.path])}: ${place}, ${fit} (${LOSS_LABELS[issue.loss]})`);
      print_shape(issue, "      ");
    });
  }

  if (report.empty_subsections.length > 0) {
    console.log(
      `  Empty subsections (${report.empty_subsections.length}), nothing exported for them; read as empty, not drift:`,
    );
    report.empty_subsections.forEach((issue) => console.log(`    ${format_path([issue.section, ...issue.path])}`));
  }

  if (report.unknown_keys.length > 0) {
    console.log(`  Unknown keys (${report.unknown_keys.length}), ignored by the app:`);
    report.unknown_keys.forEach((issue) => {
      const suffix =
        issue.path.length === 0 ? " (new top-level section)" : issue.under ? ` (under ${issue.under})` : "";
      console.log(`    ${format_path([issue.section, ...issue.path])}: ${issue.received}${suffix}`);
      print_shape(issue, "      ");
    });
  }

  if (report.undescribed.length > 0) {
    console.log(`  Contents not in the schema yet (${report.undescribed.length}), accepted without being checked:`);
    report.undescribed.forEach((issue) => {
      console.log(`    ${format_path([issue.section, ...issue.path])}`);
      print_shape(issue, "      ");
    });
  }

  if (report.may_be_capped) {
    console.log(`  Note: the issue list is capped at ${MAX_SCHEMA_ISSUES} entries, some issues may not be shown.`);
  }

  console.log("");
}

function print_summary(reports: File_Report[]) {
  const summary = summarize(reports);
  console.log(
    `Summary: ${summary.files} file(s) checked: ${summary.ok} OK, ${summary.new_content_only} with new content only, ` +
      `${summary.drift} with schema drift, ${summary.unreadable} unreadable.`,
  );

  if (has_failed(reports)) {
    console.log("FAILED: missing sections, subsections that don't match or unreadable files (see above).");
  } else if (summary.new_content_only > 0) {
    console.log("PASSED: new content only. The app ignores it; add it to the schema with the contents listed.");
  } else {
    console.log("PASSED: every export matches the schema.");
  }
}

function print_shape(issue: Schema_Issue, indent: string) {
  if (!("shape" in issue) || !issue.shape) return;
  format_shape_lines(issue.shape).forEach((line) => console.log(`${indent}${line}`));
}

function group_by_subsection(issues: Mismatch_Issue[]): Map<string, Mismatch_Issue[]> {
  const groups = new Map<string, Mismatch_Issue[]>();
  issues.forEach((issue) => {
    const area = format_path([issue.section, ...issue.path.slice(0, 1)]);
    groups.set(area, [...(groups.get(area) ?? []), issue]);
  });
  return groups;
}

function format_path(segments: string[]): string {
  return segments.reduce((text, segment) => {
    if (segment === "[]") return `${text}[]`;
    return text ? `${text} > ${segment}` : segment;
  }, "");
}

function format_types(issue: Schema_Issue): string {
  return `expected ${issue.expected.join(" | ") || "?"}, received ${issue.received}`;
}
