import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import {
  type Issue_Collector,
  MAX_SCHEMA_ISSUES,
  add_issue,
  are_lost_parts_absent,
  finalize_issues,
} from "@/stores/schema_drift";
import { validate_sections } from "@/stores/validate_sections";

describe("finalize_issues", () => {
  test("keeps every empty subsection when the list is capped, so the slides that read it stay skipped", () => {
    const collector: Issue_Collector = new Map();
    for (let index = 0; index < MAX_SCHEMA_ISSUES; index++) {
      add_issue(collector, {
        section: "Your Activity",
        kind: "unknown_key",
        path: [`Key${index}`],
        expected: ["undefined"],
        received: "string",
        name: "?",
        count: 1,
        shape: { types: ["string"] },
      });
    }
    add_issue(collector, {
      section: "Comment",
      kind: "empty_subsection",
      path: ["Comments"],
      expected: ["object"],
      received: "object",
    });

    const issues = finalize_issues(collector);
    assert.equal(issues.length, MAX_SCHEMA_ISSUES);
    assert.equal(issues.at(-1)?.kind, "empty_subsection");
  });
});

test("parts that aren't in the file are told apart from parts that can't be read", () => {
  const check = (change: (activity: Record<string, unknown>) => void) => {
    const data = structuredClone(generate_demo_data());
    change(data["Your Activity"]);
    return are_lost_parts_absent(validate_sections(data).schema_issues);
  };
  assert.equal(
    check(() => {}),
    false,
  );
  assert.equal(
    check((activity) => delete activity["Watch History"]),
    true,
  );
  assert.equal(
    check((activity) => (activity["Watch History"] = "none")),
    false,
  );
  assert.equal(
    check((activity) => {
      delete activity["Like List"];
      activity["Watch History"] = "none";
    }),
    false,
  );
});
