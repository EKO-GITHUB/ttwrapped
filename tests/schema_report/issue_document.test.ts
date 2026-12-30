import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { z } from "zod";
import type { Report_Item } from "@/lib/schema_report/report_wire_schema";
import { resolve_path } from "@/lib/schema_report/schema_walker";
import {
  type Drift_State,
  MAX_BODY_CHARS,
  MAX_HIDDEN_ROWS,
  MAX_NEW_ROWS_PER_WRITE,
  MAX_ROWS,
  decode_state,
  encode_state,
  get_known_row_ids,
  get_row_id,
  has_visible_change,
  issue_title,
  merge_state,
  parse_issue_slugs,
  render_issue_body,
  render_issue_document,
} from "@/lib/schema_report/server/issue_document";
import type { Field_Shape } from "@/stores/field_shape";
import type { Loss, Section_Name } from "@/stores/schema_drift";
import { STAT_SLIDE_SOURCES, Stat_Slide_Source } from "@/stores/slide_sources";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";

const SAMPLE_ITEMS: Report_Item[] = [
  {
    kind: "invalid_subsection",
    section: "Your Activity",
    path: ["Watch History", "VideoList", "[]", "Date"],
    received: "number",
  },
  { kind: "unknown_key", section: "Your Activity", path: ["Follower"], count: 2 },
  { kind: "missing_section", section: "Your Activity", received: "null" },
];

const DATE_AS_ARRAY: Report_Item = {
  kind: "invalid_subsection",
  section: "Your Activity",
  path: ["Watch History", "VideoList", "[]", "Date"],
  received: "array",
};

const ROW_LINE = /^[A-Za-z0-9 _\-[\]*>:|,().+]+$/;

describe("issue document", () => {
  test("titles are constants", () => {
    const missing = (section: Section_Name): Report_Item => ({ kind: "missing_section", section, received: "null" });
    const added = (section: Section_Name): Report_Item => ({ kind: "unknown_key", section, path: [], count: 1 });
    const new_section: Report_Item = { kind: "unknown_section", count: 1 };

    assert.equal(issue_title([missing("Your Activity")]), "Schema drift: Your Activity");
    assert.equal(issue_title([{ kind: "unrecognised_export", sections_found: "0" }]), "Schema drift: export layout");
    assert.equal(
      issue_title((["Profile", "Post", "Ads and data", "App Settings", "Comment"] as const).map(missing)),
      "Schema drift: Ads and data, App Settings, Comment and 2 more",
    );
    assert.equal(
      issue_title([missing("Comment"), added("Comment"), added("Ads and data"), new_section]),
      "Schema drift: Comment (new fields in 2 other sections)",
    );
    assert.equal(issue_title([added("Tiktok Live"), new_section]), "New in the export: Tiktok Live, export layout");
  });

  test("state round-trips losslessly through the rendered body", () => {
    const first = merge_state(null, ["your-activity"], SAMPLE_ITEMS, "2026-12-03", "abc1234");
    const second = merge_state(first, ["your-activity"], SAMPLE_ITEMS, "2026-12-05", "def5678");
    const { state, body } = render_issue_document(second);

    assert.deepEqual(decode_state(body, ["your-activity"]), state);
    assert.ok(body.endsWith(`<!-- ttwrapped-drift-state:v2 ${encode_state(state)} -->`));
    assert.equal(state.days_seen, 2);
    assert.deepEqual(state.builds, ["abc1234", "def5678"]);
    assert.ok(state.rows.every((row) => row.days === 2 && row.first === "2026-12-03" && row.last === "2026-12-05"));
  });

  test("a state written when closed issues were still reopened decodes without the builds that reopened it", () => {
    const { state, body } = render_issue_document(
      merge_state(null, ["your-activity"], SAMPLE_ITEMS, "2026-12-03", "abc1234"),
    );
    const legacy = Buffer.from(JSON.stringify({ ...state, reopened_builds: ["abc1234"] })).toString("base64");

    assert.deepEqual(decode_state(body.replace(encode_state(state), legacy), ["your-activity"]), state);
  });

  test("the body is the fixed template plus vocabulary-only rows", () => {
    const { body } = render_issue_document(merge_state(null, ["your-activity"], SAMPLE_ITEMS, "2026-12-03", "abc1234"));
    const lines = body.split("\n");
    const last_line = lines.at(-1);

    assert.equal(lines[0], "<!-- ttwrapped:schema-drift:v2 sections=your-activity -->");
    assert.deepEqual(parse_issue_slugs(body), ["your-activity"]);
    assert.ok(lines[1] !== undefined);
    assert.match(lines[1], /^\*\*Automated, unverified report\.\*\* .*\*\*Your Activity\*\*/);
    assert.equal(lines[3], "- First seen: 2026-12-03 · Last seen: 2026-12-03 · Seen on 1 day");
    assert.equal(lines[4], "- Builds: abc1234");

    const rows = get_row_lines(body);
    assert.equal(rows.length, 3);
    assert.ok(body.indexOf("**Couldn't be read**") < body.indexOf("Watch History > VideoList"));
    assert.ok(body.indexOf("Watch History > VideoList") < body.indexOf("**New in the export**"));
    assert.ok(body.indexOf("**New in the export**") < body.indexOf("Your Activity > Follower"));
    for (const row of rows) assert.match(row, ROW_LINE);
    assert.ok(rows.some((row) => row.startsWith("Your Activity > Follower: 2 unrecognised fields ")));
    assert.ok(rows.some((row) => row.includes("Watch History > VideoList > [] > Date: expected string, got number")));
    assert.ok(rows.every((row) => row.endsWith("[first 2026-12-03, last 2026-12-03, 1 day]")));

    assert.ok(last_line !== undefined);
    assert.match(last_line, /^<!-- ttwrapped-drift-state:v2 [A-Za-z0-9+/]+={0,2} -->$/);
    const non_ascii = [...body].filter((char) => char.charCodeAt(0) > 0x7e);
    assert.deepEqual([...new Set(non_ascii)], ["·"]);
  });

  test("row ids ignore the unknown-key count and keep the highest count seen", () => {
    const two: Report_Item = { kind: "unknown_key", section: "Your Activity", path: ["Follower"], count: 2 };
    const four: Report_Item = { ...two, count: 4 };
    assert.equal(get_row_id(two), get_row_id(four));

    const state = merge_state(
      merge_state(null, ["your-activity"], [four], "2026-12-03", "abc1234"),
      ["your-activity"],
      [two],
      "2026-12-04",
      "abc1234",
    );
    assert.equal(state.rows.length, 1);
    const [row] = state.rows;
    assert.ok(row);
    assert.equal(row.kind === "unknown_key" && row.count_max, 4);
    assert.equal(count_new_rows(state, [two]), 0);
  });

  test("the export layout issue holds unknown_section and unrecognised_export rows", () => {
    const items: Report_Item[] = [{ kind: "unrecognised_export", sections_found: "0" }];
    const { state, body } = render_issue_document(merge_state(null, ["export-layout"], items, "2026-12-03", "dev"));
    assert.ok(body.includes("Export layout not recognised: 0 of 11 sections found"));
    assert.ok(body.includes("**the export layout**"));
    assert.deepEqual(decode_state(body, ["export-layout"]), state);
    assert.equal(decode_state(body, ["your-activity"]), null);

    const top_level = merge_state(
      state,
      ["export-layout"],
      [{ kind: "unknown_section", count: 3 }],
      "2026-12-03",
      "dev",
    );
    assert.ok(render_issue_document(top_level).body.includes("Top level: 3 unrecognised sections"));
  });

  test("tolerates an undecodable or edited state", () => {
    const { body } = render_issue_document(merge_state(null, ["your-activity"], SAMPLE_ITEMS, "2026-12-03", "abc1234"));
    const encoded = /ttwrapped-drift-state:v2 (\S+) -->/.exec(body)?.[1];
    assert.ok(encoded);
    const tampered_rows = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
    tampered_rows.rows[0].path = ["Watch History", "<script>"];
    const tampered = Buffer.from(JSON.stringify(tampered_rows)).toString("base64");
    const extra_key = Buffer.from(JSON.stringify({ ...tampered_rows, rows: [], note: "hi" })).toString("base64");

    assert.equal(decode_state("no state here", ["your-activity"]), null);
    assert.equal(decode_state(body.replace(encoded, "!!!notbase64"), ["your-activity"]), null);
    assert.equal(
      decode_state(body.replace(encoded, Buffer.from("{not json").toString("base64")), ["your-activity"]),
      null,
    );
    assert.equal(decode_state(body.replace(encoded, tampered), ["your-activity"]), null);
    assert.equal(decode_state(body.replace(encoded, extra_key), ["your-activity"]), null);
    assert.equal(decode_state(body, ["tiktok-live"]), null);
    assert.equal(parse_issue_slugs("<!-- ttwrapped:schema-drift:v1 section=not-a-section -->"), null);
    assert.equal(parse_issue_slugs("<!-- ttwrapped:schema-drift:v2 sections=profile,not-a-section -->"), null);
    assert.equal(parse_issue_slugs("<!-- ttwrapped:schema-drift:v2 sections=profile,comment -->"), null, "unsorted");
    assert.equal(parse_issue_slugs("<!-- ttwrapped:schema-drift:v2 sections=comment,comment -->"), null);
    assert.equal(parse_issue_slugs("<!-- ttwrapped:schema-drift:v2 sections= -->"), null);
    assert.equal(parse_issue_slugs(` ${body}`), null);
  });

  test("caps: one report's worth of new rows per write, 100 rows with eviction, rows not shown, body size", () => {
    // Fewer than MAX_HIDDEN_ROWS over the limit, however long the schema gets: from there on, the body says "or more".
    const items = all_unknown_key_items().slice(0, MAX_ROWS + MAX_NEW_ROWS_PER_WRITE);
    assert.ok(items.length > MAX_ROWS + 30);

    let state = merge_state(null, ["your-activity"], items, "2026-12-01", "abc1234");
    assert.equal(state.rows.length, MAX_NEW_ROWS_PER_WRITE);

    for (let day = 2; day <= 9; day++) {
      state = merge_state(state, ["your-activity"], items, `2026-12-0${day}`, "abc1234");
    }
    assert.equal(state.rows.length, MAX_ROWS);

    const fresh = render_issue_document(
      merge_state(state, ["your-activity"], items.slice(0, 10), "2026-12-10", "abc1234"),
    );
    assert.ok(fresh.body.length < MAX_BODY_CHARS);
    assert.deepEqual(decode_state(fresh.body, ["your-activity"]), fresh.state);

    const many_days = merge_state(fresh.state, ["your-activity"], items.slice(-30), "2026-12-11", "abc1234");
    assert.ok(many_days.rows.length <= MAX_ROWS);
    assert.ok(many_days.hidden.length > 0);
    const rendered = render_issue_document(many_days);
    assert.ok(rendered.body.includes(`(+${rendered.state.hidden.length} more rows not shown)`));
  });

  test("keeps only the last 10 builds", () => {
    let state = merge_state(
      null,
      ["comment"],
      [{ kind: "missing_section", section: "Comment", received: "null" }],
      "2026-12-01",
      "aaaaaaa",
    );
    for (let index = 0; index < 12; index++) {
      state = merge_state(state, ["comment"], [], "2026-12-01", index.toString(16).padStart(7, "0"));
    }
    assert.equal(state.builds.length, 10);
    assert.equal(state.builds[9], "000000b");
  });

  test("rows evicted for the body limit stay hidden: no churn, each counted once as not shown", () => {
    const items = all_invalid_items();
    let state: Drift_State | null = null;
    const write = (day: string) => {
      const { body } = render_issue_document(merge_state(state, ["your-activity"], items, day, "abc1234"));
      assert.ok(body.length < MAX_BODY_CHARS);
      state = decode_state(body, ["your-activity"])!;
      assert.ok(state);
      return state;
    };

    for (let day = 1; day <= 9; day++) write(`2026-12-0${day}`);
    const settled = write("2026-12-10");
    assert.ok(settled.hidden.length > 0);
    assert.equal(count_new_rows(settled, items), items.length - settled.rows.length - settled.hidden.length);

    const repeat = write("2026-12-10");
    assert.deepEqual(repeat.hidden, settled.hidden);
    assert.deepEqual(repeat.rows, settled.rows);

    const evicted = items.filter((item) => settled.hidden.includes(get_row_id(item)));
    assert.ok(evicted.length > 0);
    assert.equal(count_new_rows(settled, evicted), 0);
  });

  test("a new row that finds no room is hidden once instead of on every report", () => {
    const items = all_unknown_key_items().slice(0, MAX_ROWS);
    let state = merge_state(null, ["your-activity"], [], "2026-12-01", "abc1234");
    for (let start = 0; start < MAX_ROWS; start += MAX_NEW_ROWS_PER_WRITE) {
      state = merge_state(
        state,
        ["your-activity"],
        items.slice(start, start + MAX_NEW_ROWS_PER_WRITE),
        "2026-12-01",
        "abc1234",
      );
    }
    state = merge_state(state, ["your-activity"], items, "2026-12-02", "abc1234");
    assert.equal(state.rows.length, MAX_ROWS);
    assert.ok(state.rows.every((row) => row.days > 1));

    const extra = DATE_AS_ARRAY;
    assert.ok(!state.rows.some((row) => row.id === get_row_id(extra)));
    for (let report = 0; report < 3; report++) {
      assert.equal(count_new_rows(state, [extra]), report === 0 ? 1 : 0);
      state = merge_state(state, ["your-activity"], [extra], "2026-12-02", "abc1234");
      assert.equal(state.hidden.length, 1);
    }
    assert.deepEqual(state.hidden, [get_row_id(extra)]);
  });

  test("only a new day, build or listed row is a visible change; a row that ends up hidden is not", () => {
    const items = all_unknown_key_items().slice(0, MAX_ROWS);
    let full = merge_state(null, ["your-activity"], [], "2026-12-01", "abc1234");
    for (let start = 0; start < MAX_ROWS; start += MAX_NEW_ROWS_PER_WRITE) {
      full = merge_state(
        full,
        ["your-activity"],
        items.slice(start, start + MAX_NEW_ROWS_PER_WRITE),
        "2026-12-01",
        "abc1234",
      );
    }
    full = merge_state(full, ["your-activity"], items, "2026-12-02", "abc1234");
    assert.equal(count_new_rows(full, [DATE_AS_ARRAY]), 1);

    const hidden_only = merge_state(full, ["your-activity"], [DATE_AS_ARRAY], "2026-12-02", "abc1234");
    assert.equal(hidden_only.hidden.length, full.hidden.length + 1);
    assert.equal(has_visible_change(full, hidden_only), false);
    assert.equal(has_visible_change(full, merge_state(full, ["your-activity"], [], "2026-12-03", "abc1234")), true);
    assert.equal(has_visible_change(full, merge_state(full, ["your-activity"], [], "2026-12-02", "def5678")), true);
    assert.equal(has_visible_change(null, full), true);

    const partial = merge_state(null, ["your-activity"], items.slice(0, 1), "2026-12-02", "abc1234");
    const grown = merge_state(partial, ["your-activity"], items.slice(0, 2), "2026-12-02", "abc1234");
    assert.equal(has_visible_change(partial, grown), true);
    assert.equal(
      has_visible_change(grown, merge_state(grown, ["your-activity"], items.slice(0, 2), "2026-12-02", "abc1234")),
      false,
    );
  });

  test("the hidden list stops at 100 ids and the body then says 'or more'", () => {
    const items = all_unknown_key_items().slice(0, MAX_ROWS);
    let full = merge_state(null, ["your-activity"], [], "2026-12-01", "abc1234");
    for (let start = 0; start < MAX_ROWS; start += MAX_NEW_ROWS_PER_WRITE) {
      full = merge_state(
        full,
        ["your-activity"],
        items.slice(start, start + MAX_NEW_ROWS_PER_WRITE),
        "2026-12-01",
        "abc1234",
      );
    }
    full = merge_state(full, ["your-activity"], items, "2026-12-02", "abc1234");
    const remembered = Array.from({ length: MAX_HIDDEN_ROWS }, (_, index) => index.toString(16).padStart(16, "0"));
    const saturated = merge_state(
      { ...full, hidden: remembered },
      ["your-activity"],
      [DATE_AS_ARRAY],
      "2026-12-02",
      "abc1234",
    );

    assert.deepEqual(saturated.hidden, remembered);
    assert.equal(saturated.rows.length, MAX_ROWS);
    assert.ok(render_issue_body(saturated).includes(`(+${MAX_HIDDEN_ROWS} or more rows not shown)`));
  });

  test("hidden ids are validated and never shadow a listed row", () => {
    const { state, body } = render_issue_document(
      merge_state(null, ["your-activity"], SAMPLE_ITEMS, "2026-12-03", "abc1234"),
    );
    const with_hidden = (hidden: unknown) =>
      body.replace(encode_state(state), Buffer.from(JSON.stringify({ ...state, hidden })).toString("base64"));

    const [first_row] = state.rows;
    assert.ok(first_row);
    assert.deepEqual(decode_state(with_hidden([first_row.id, "00000000000000ff"]), ["your-activity"])?.hidden, [
      "00000000000000ff",
    ]);
    assert.equal(decode_state(with_hidden(["not-an-id"]), ["your-activity"]), null);
    assert.equal(
      decode_state(with_hidden(Array(MAX_HIDDEN_ROWS + 1).fill("00000000000000ff")), ["your-activity"]),
      null,
    );
  });

  test("one issue can cover several sections, with every row under its own section", () => {
    const items: Report_Item[] = [
      { kind: "unknown_key", section: "Profile", path: ["ProfileViews"], count: 1 },
      { kind: "unknown_section", count: 2 },
      ...SAMPLE_ITEMS,
      { kind: "missing_section", section: "Comment", received: "undefined" },
    ];
    const slugs = ["export-layout", "profile", "comment", "your-activity", "comment"];
    const { state, body } = render_issue_document(merge_state(null, slugs, items, "2026-12-03", "abc1234"));

    assert.deepEqual(state.sections, ["comment", "profile", "your-activity", "export-layout"]);
    assert.equal(
      body.split("\n")[0],
      "<!-- ttwrapped:schema-drift:v2 sections=comment,profile,your-activity,export-layout -->",
    );
    assert.deepEqual(parse_issue_slugs(body), state.sections);
    assert.match(body, /for \*\*Comment\*\*, \*\*Profile\*\*, \*\*Your Activity\*\* and \*\*the export layout\*\*\./);
    assert.deepEqual(decode_state(body, state.sections), state);
    assert.equal(decode_state(body, ["profile"]), null);

    const rows = get_row_lines(body);
    assert.equal(rows.length, items.length);
    assert.deepEqual(
      rows.map((row) => row.split(/[ :]/)[0]),
      ["Comment", "Your", "Your", "Profile", "Your", "Top"],
      "what couldn't be read comes first, each part grouped by section in issue order",
    );
  });

  test("an issue filed before issues could cover several sections still decodes, and is rewritten in the new form", () => {
    const current = merge_state(null, ["your-activity"], SAMPLE_ITEMS, "2026-12-03", "abc1234");
    const { sections, rows, ...rest } = current;
    const v1_state = {
      ...rest,
      v: 1,
      section: sections[0],
      rows: rows.map(({ section, ...row }) => {
        assert.equal(section, "your-activity");
        return row;
      }),
    };
    const v1_body = [
      "<!-- ttwrapped:schema-drift:v1 section=your-activity -->",
      "Earlier text",
      `<!-- ttwrapped-drift-state:v1 ${Buffer.from(JSON.stringify(v1_state)).toString("base64")} -->`,
    ].join("\n");

    assert.deepEqual(parse_issue_slugs(v1_body), ["your-activity"]);
    const decoded = decode_state(v1_body, ["your-activity"]);
    assert.deepEqual(decoded, current);
    assert.equal(decode_state(v1_body, ["comment"]), null);

    const rewritten = render_issue_document(merge_state(decoded, ["your-activity"], [], "2026-12-04", "abc1234")).body;
    assert.ok(rewritten.startsWith("<!-- ttwrapped:schema-drift:v2 sections=your-activity -->"));
    assert.equal(decode_state(rewritten, ["your-activity"])?.days_seen, 2);
  });

  test("a subsection found elsewhere is a row of its own, apart from where it was found and whether it fits", () => {
    const found: Report_Item = {
      kind: "found_elsewhere",
      section: "Your Activity",
      path: ["Like List"],
      found_in: "Income+ Wallet",
      fits: true,
    };
    const elsewhere: Report_Item = { ...found, found_in: "unrecognised_section", fits: false };
    const { state, body } = render_issue_document(
      merge_state(null, ["your-activity"], [found, elsewhere, found], "2026-12-03", "abc1234"),
    );

    assert.equal(state.rows.length, 2);
    assert.deepEqual(decode_state(body, ["your-activity"]), state);
    const rows = get_row_lines(body);
    for (const row of rows) assert.match(row, ROW_LINE);
    assert.ok(
      rows.some((row) =>
        row.startsWith("Your Activity > Like List: missing, but found under Income+ Wallet (format matches)"),
      ),
    );
    assert.ok(
      rows.some((row) =>
        row.startsWith(
          "Your Activity > Like List: missing, but found under an unrecognised top-level section (format differs)",
        ),
      ),
    );
  });

  test("new content is listed with its contents, which later reports complete", () => {
    const reposts = (items?: Field_Shape): Report_Item => ({
      kind: "unknown_key",
      section: "Your Activity",
      path: [],
      under: "Likes and Favorites",
      count: 1,
      name: "Reward History",
      shape: { types: ["object"], fields: { RewardList: items ? { types: ["array"], items } : { types: ["null"] } } },
    });
    const story: Report_Item = {
      kind: "undescribed",
      section: "Your Activity",
      path: ["Collection"],
      shape: { types: ["object"], fields: { CollectionList: { types: ["array"], items: { types: ["string"] } } } },
    };
    const other: Report_Item = { kind: "unknown_key", section: "Your Activity", path: [], count: 2, name: "? Cards" };
    const merge = (previous: Drift_State | null, items: Report_Item[]) =>
      render_issue_document(merge_state(previous, ["your-activity"], items, "2026-12-03", "abc1234"));

    const first = merge(null, [reposts(), story, other]);
    assert.equal(first.state.rows.length, 3, "new fields with different names are rows of their own");
    assert.deepEqual(decode_state(first.body, ["your-activity"]), first.state);
    assert.ok(first.body.includes("Your Activity > Reward History (under Likes and Favorites): new field "));
    assert.ok(first.body.includes("\n    { RewardList: null }\n"));
    assert.ok(first.body.includes("Your Activity > Collection: contents not in the schema yet "));
    assert.ok(first.body.includes("\n    { CollectionList: string[] }\n"));
    assert.ok(first.body.includes("Your Activity > ? Cards: 2 new fields "));
    for (const step of ["- New fields:", "- Contents not in the schema yet:"]) assert.ok(first.body.includes(step));
    assert.ok(!first.body.includes("- Got missing:"));

    const item_shape: Field_Shape = { types: ["object"], fields: { Date: { types: ["string"] } } };
    const second = merge(first.state, [reposts(item_shape)]);
    assert.equal(second.state.rows.length, 3);
    assert.ok(second.body.includes("\n    { RewardList: { Date: string }[] | null }\n"));
    assert.equal(has_visible_change(first.state, second.state), true);
    assert.equal(has_visible_change(second.state, merge(second.state, [reposts()]).state), false);
  });

  test("a mismatch in every item becomes one in some items once a report says so", () => {
    const missing = (share: "every" | "some"): Report_Item => ({ ...DATE_AS_ARRAY, received: "undefined", share });
    const first = merge_state(null, ["your-activity"], [missing("every")], "2026-12-03", "abc1234");
    const second = merge_state(first, ["your-activity"], [missing("some")], "2026-12-03", "abc1234");
    assert.ok(render_issue_body(first).includes("Date: expected string, got missing in every item"));
    assert.ok(render_issue_body(first).includes("- Got missing:"));
    assert.ok(render_issue_body(second).includes("Date: expected string, got missing in some items"));
    assert.equal(second.rows.length, 1);
  });

  test("rows are listed by what they cost the app, and only those that lost a subsection skip slides", () => {
    const of_watch_history = (field: string, loss: Loss): Report_Item => ({
      kind: "invalid_subsection",
      section: "Your Activity",
      path: ["Watch History", "VideoList", "[]", field],
      received: "null",
      loss,
    });
    const merge = (previous: Drift_State | null, ...items: Report_Item[]) =>
      merge_state(previous, ["your-activity"], items, "2026-12-03", "abc1234");

    const first = merge(null, of_watch_history("Link", "none"), of_watch_history("Date", "some"));
    const body = render_issue_body(first);
    const order = ["**Couldn't be read**", "> Date:", "**Differs from the schema**", "> Link:", "**Impact**"];
    assert.deepEqual(
      order.map((text) => body.indexOf(text)),
      order.map((text) => body.indexOf(text)).sort((a, b) => a - b),
    );
    assert.ok(body.includes("- Slides skipped: none\n- Shown in part: Your Activity > Watch History\n"));
    assert.deepEqual(decode_state(body, ["your-activity"]), first);

    const second = merge(first, of_watch_history("Date", "all"));
    assert.ok(has_visible_change(first, second));
    assert.ok(render_issue_body(second).includes("- Slides skipped: Feed, "));
    assert.equal(has_visible_change(second, merge(second, of_watch_history("Date", "some"))), false);
  });

  test("the body says which slides the rows skip, and how to reproduce and fix them", () => {
    const body_for = (slugs: string[], items: Report_Item[], build = "abc1234") =>
      render_issue_document(merge_state(null, slugs, items, "2026-12-03", build)).body;
    const line_of = (body: string, prefix: string) => body.split("\n").find((line) => line.startsWith(prefix));

    const watch_history = body_for(["your-activity"], [SAMPLE_ITEMS[0]!, SAMPLE_ITEMS[1]!]);
    assert.equal(
      line_of(watch_history, "- Slides skipped:"),
      "- Slides skipped: Feed, Video age, Time, Hours, Days, Busiest day, Comeback, You and others, TikTok personality",
    );
    assert.equal(
      line_of(watch_history, "- Schema as of the last build:"),
      "- Schema as of the last build: https://github.com/EKO-GITHUB/ttwrapped/blob/abc1234/src/types/TikTok_Data_Schema.ts",
    );
    assert.ok(watch_history.includes("run `pnpm schema:check`"));
    assert.equal(line_of(watch_history, "- Found elsewhere:"), undefined);

    const unknown_only = body_for(["your-activity"], [SAMPLE_ITEMS[1]!], "dev");
    assert.equal(line_of(unknown_only, "- Slides skipped:"), "- Slides skipped: none");
    assert.equal(
      line_of(unknown_only, "- Schema as of the last build:"),
      "- Schema as of the last build: src/types/TikTok_Data_Schema.ts",
    );

    const moved = body_for(
      ["comment", "your-activity"],
      [
        { kind: "missing_section", section: "Comment", received: "undefined" },
        { kind: "found_elsewhere", section: "Comment", path: ["Comments"], found_in: "top_level", fits: true },
        {
          kind: "found_elsewhere",
          section: "Your Activity",
          path: ["Favorite Videos"],
          found_in: "Profile",
          fits: true,
        },
      ],
    );
    assert.equal(line_of(moved, "- Slides skipped:"), "- Slides skipped: Comments");
    assert.ok(line_of(moved, "- Found elsewhere:")?.includes("`newer_layout_locations` in `src/stores/constants.ts`"));
    const rows = moved.split("\n").filter((line) => line.includes("[first "));
    assert.ok(rows[0]?.startsWith("Comment: section missing"), "a section's own row comes before its subsections");

    const unrecognised = body_for(["export-layout"], [{ kind: "unrecognised_export", sections_found: "0" }]);
    assert.equal(
      line_of(unrecognised, "- Slides skipped:"),
      `- Slides skipped: ${STAT_SLIDE_SOURCES.map((slide) => slide.label).join(", ")}`,
    );
  });

  test("every subsection a slide reads is in the schema", () => {
    for (const slide of STAT_SLIDE_SOURCES as readonly Stat_Slide_Source[]) {
      for (const ref of [...slide.needs, ...(slide.needs_one_of ?? []), ...(slide.uses ?? [])])
        assert.ok(resolve_path(ref.section, [ref.subsection]), `${slide.id} ${ref.subsection}`);
    }
  });

  test("a row outside the issue's sections makes the state undecodable", () => {
    const { state, body } = render_issue_document(
      merge_state(null, ["your-activity"], SAMPLE_ITEMS, "2026-12-03", "abc1234"),
    );
    const [first_row, ...other_rows] = state.rows;
    assert.ok(first_row);
    const foreign = { ...state, rows: [{ ...first_row, section: "comment" }, ...other_rows] };
    const edited = body.replace(encode_state(state), Buffer.from(JSON.stringify(foreign)).toString("base64"));
    assert.equal(decode_state(edited, ["your-activity"]), null);
  });

  test("evicts rows until the body is under the limit", () => {
    const long_path = Array.from({ length: 8 }, (_, index) => `${index}${"x".repeat(95)}`);
    const base = merge_state(null, ["your-activity"], [], "2026-12-01", "abc1234");
    const rows = Array.from({ length: MAX_ROWS }, (_, index) => ({
      id: index.toString(16).padStart(16, "0"),
      section: "your-activity",
      kind: "unknown_key" as const,
      path: [...long_path.slice(0, 7), `n${index}`],
      count_max: 1 as const,
      first: "2026-12-01",
      last: "2026-12-01",
      days: index % 2 ? 1 : 3,
    }));
    const { state, body } = render_issue_document({ ...base, rows });
    assert.ok(body.length < MAX_BODY_CHARS, String(body.length));
    assert.ok(state.rows.length < MAX_ROWS);
    assert.equal(state.hidden.length, MAX_ROWS - state.rows.length);
    assert.ok(body.includes(`(+${state.hidden.length} more rows not shown)`));
  });
});

/** The first line of every row in the body's code blocks, without the indented contents. */
function get_row_lines(body: string): string[] {
  const blocks = [...body.matchAll(/```text\n([^`]*)\n```/g)].map((match) => match[1] ?? "");
  return blocks.flatMap((block) => block.split("\n")).filter((line) => !line.startsWith(" "));
}

function all_unknown_key_items(): Report_Item[] {
  const section_schema = TikTok_Data_Schema.shape["Your Activity"] as z.ZodType;
  const unknown_keys = collect_object_paths(section_schema).map((path): Report_Item => ({
    kind: "unknown_key",
    section: "Your Activity",
    path,
    count: 1,
  }));
  return [...unknown_keys, ...all_invalid_items()];
}

function all_invalid_items(): Report_Item[] {
  return collect_leaf_paths(TikTok_Data_Schema.shape["Your Activity"] as z.ZodType).flatMap((path) =>
    (["boolean", "null"] as const).map((received): Report_Item => ({
      kind: "invalid_subsection",
      section: "Your Activity",
      path,
      received,
    })),
  );
}

function collect_object_paths(node: z.ZodType, path: string[] = []): string[][] {
  switch (node.def.type) {
    case "object":
      return [
        path,
        ...Object.entries((node as z.ZodObject).shape).flatMap(([key, child]) =>
          collect_object_paths(child as z.ZodType, [...path, key]),
        ),
      ];
    case "array":
      return collect_object_paths((node as z.ZodArray).element as z.ZodType, [...path, "[]"]);
    case "record":
      return collect_object_paths((node as z.ZodRecord).valueType as z.ZodType, [...path, "*"]);
    case "optional":
    case "nullable":
      return collect_object_paths((node as z.ZodOptional | z.ZodNullable).unwrap() as z.ZodType, path);
    default:
      return [];
  }
}

function collect_leaf_paths(node: z.ZodType, path: string[] = []): string[][] {
  switch (node.def.type) {
    case "object":
      return Object.entries((node as z.ZodObject).shape).flatMap(([key, child]) =>
        collect_leaf_paths(child as z.ZodType, [...path, key]),
      );
    case "array":
      return collect_leaf_paths((node as z.ZodArray).element as z.ZodType, [...path, "[]"]);
    case "optional":
    case "nullable":
      return collect_leaf_paths((node as z.ZodOptional | z.ZodNullable).unwrap() as z.ZodType, path);
    case "string":
    case "number":
      return [path];
    default:
      return [];
  }
}

function count_new_rows(state: Drift_State | null, items: Report_Item[]): number {
  const known_ids = get_known_row_ids(state);
  return new Set(items.map(get_row_id).filter((id) => !known_ids.has(id))).size;
}
