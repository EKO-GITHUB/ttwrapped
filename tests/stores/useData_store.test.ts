import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, mock, test } from "node:test";
import { build_report } from "@/lib/schema_report/build_report";
import { has_results, useData_store } from "@/stores/useData_store";

const JSON_EXPORT = readFileSync(join("tests", "formats", "2026-12.json"), "utf8");
const WATCHED = Array.from(
  { length: 30 },
  (_, index) => `Date: 2026-11-01 20:${index + 10}:00 UTC\nLink: https://www.tiktokv.com/share/video/${index}/\n`,
).join("\n");

describe("handle_file_load", () => {
  beforeEach(() => {
    globalThis.requestAnimationFrame ??= (callback) => Number(setTimeout(() => callback(0), 0));
    useData_store.getState().reset();
  });

  test("opens the story for a single TXT file with something to show", async () => {
    const state = await load("Watch History.txt", WATCHED);
    assert.equal(state.error, null);
    assert.equal(state.view_state, "slideshow");
    assert.equal(state.export_format, "txt");
    assert.ok(state.slide_ids.length > 1);
    assert.equal((await load("user_data_tiktok.json", JSON_EXPORT)).export_format, "json");
  });

  test("asks for another file when there is nothing to make a story of", async () => {
    const block_list = await load("Block List.txt", "Date: 2026-11-01 20:01:00 UTC\nUsername: a\n");
    assert.match(block_list.error?.title ?? "", /“Block List\.txt” alone isn't enough/);
    assert.equal(block_list.view_state, "upload");
    assert.match((await load("package.json", '{"name":"a"}')).error?.title ?? "", /isn't a TikTok data export/);
  });

  test("keeps open results when the next file can't be read", async () => {
    const { story_stats } = await load("user_data_tiktok.json", JSON_EXPORT);
    const state = await load("package.json", '{"name":"a"}');
    assert.ok(state.error);
    assert.equal(state.is_loading, false);
    assert.equal(state.story_stats, story_stats);
    assert.ok(has_results(state));
  });

  test("never sends a format report about a TXT export", async () => {
    const send = mock.method(globalThis, "fetch", () => Promise.resolve(Response.json({})));
    const drifted = JSON.parse(JSON_EXPORT) as Record<string, unknown>;
    drifted["New Section"] = { List: [] };
    const json_state = await load("user_data_tiktok.json", JSON.stringify(drifted));
    const report = build_report(json_state.schema_issues);
    assert.ok(report.items.length > 0);

    assert.equal((await load("Watch History.txt", WATCHED)).export_format, "txt");
    await useData_store.getState().send_schema_report(report);
    assert.equal(send.mock.callCount(), 0);

    await load("user_data_tiktok.json", JSON.stringify(drifted));
    await useData_store.getState().send_schema_report(report);
    assert.equal(send.mock.callCount(), 1);
  });

  test("shares habits once for each file, and never from the demo", async (context) => {
    const answers = ["busy", "counted", "counted"];
    const send = context.mock.method(globalThis, "fetch", () =>
      Promise.resolve(Response.json({ result: answers.shift() })),
    );
    const share = () => useData_store.getState().share_habits({ v: 1, steps: { likes: 3 } });
    const get_outcome = () => useData_store.getState().habit_share_outcome;

    await load("user_data_tiktok.json", JSON_EXPORT);
    await share();
    assert.equal(get_outcome(), "unavailable");
    await Promise.all([share(), share()]);
    assert.equal(get_outcome(), "counted");
    await share();
    assert.equal(send.mock.callCount(), 2);

    await load("user_data_tiktok.json", JSON_EXPORT);
    assert.equal(get_outcome(), null);
    const sharing = share();
    await load("user_data_tiktok.json", JSON_EXPORT);
    await sharing;
    assert.equal(get_outcome(), null);

    await useData_store.getState().load_demo_data();
    await share();
    assert.equal(send.mock.callCount(), 3);
  });
});

async function load(name: string, text: string) {
  await useData_store.getState().handle_file_load([{ file: new File([text], name), path: name }]);
  return useData_store.getState();
}
