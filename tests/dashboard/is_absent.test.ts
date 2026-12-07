import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { is_absent } from "@/lib/dashboard/is_absent";
import { Subsection_Ref } from "@/stores/schema_drift";
import { validate_sections } from "@/stores/validate_sections";

const read = (format: string): Record<string, unknown> =>
  JSON.parse(readFileSync(`tests/formats/${format}.json`, "utf8"));
const ADS: Subsection_Ref[] = [
  { section: "Ads and data", subsection: "Off TikTok Activity" },
  { section: "Ads and data", subsection: "Ad Interests" },
];

describe("a section of the dashboard", () => {
  test("is absent when an older file never had it", () => {
    const older = read("2024-01");
    for (const key of ["Ads and data", "Ads Data"]) delete older[key];
    assert.ok(is_absent(ADS, validate_sections(older)));
  });

  test("isn't absent when it is there, unreadable or missing where it should be", () => {
    const export_of_today = read("2025-11");
    assert.ok(!is_absent(ADS, validate_sections(export_of_today)));
    assert.ok(!is_absent(ADS, validate_sections({ ...export_of_today, "Ads and data": "?" })));
    delete export_of_today["Ads and data"];
    assert.ok(!is_absent(ADS, validate_sections(export_of_today)));
  });
});
