import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { type Issue_Collector, MAX_SCHEMA_ISSUES, add_issue, finalize_issues } from "@/stores/schema_drift";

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
