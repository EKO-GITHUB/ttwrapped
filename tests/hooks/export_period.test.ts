import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { get_export_period } from "@/hooks/useExport_Period";
import { build_empty_value } from "@/stores/schema_drift";
import { type Your_Activity, Your_Activity_Schema } from "@/types/TikTok_Data_Schema";

describe("get_export_period", () => {
  test("spans a real-sized watch history without overflowing the call stack", () => {
    const your_activity = build_empty_value(Your_Activity_Schema) as Your_Activity;
    const video_list = your_activity["Watch History"].VideoList;
    for (let index = 0; index < 300_000; index += 1) {
      video_list.push({ Date: index === 0 ? "2025-01-15 08:00:00" : "2026-11-30 21:00:00", Link: "" });
    }

    const period = get_export_period({ your_activity, comment: null, post: null });
    assert.equal(period.replace(/\s/g, " "), "Jan 2025 – Nov 2026");
  });

  test("is empty when nothing is loaded", () => {
    assert.equal(get_export_period({ your_activity: null, comment: null, post: null }), "");
  });

  test("reads a post list newer exports write as null as no posts", () => {
    const post = { Posts: { VideoList: null }, "Recently Deleted Posts": { PostList: [] } };
    assert.equal(get_export_period({ your_activity: null, comment: null, post }), "");
  });
});
