import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { z } from "zod";
import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import { build_report, build_report_details } from "@/lib/schema_report/build_report";
import { render_row, render_shape_lines } from "@/lib/schema_report/render_rows";
import { MAX_REPORT_BYTES, MAX_REPORT_ITEMS, SECTION_NAMES, section_slug } from "@/lib/schema_report/report_constants";
import { Report_Request_Schema, is_valid_envelope } from "@/lib/schema_report/report_wire_schema";
import { check_report_item } from "@/lib/schema_report/schema_walker";
import { merge_state, render_issue_document } from "@/lib/schema_report/server/issue_document";
import { mask_field_name } from "@/stores/field_names";
import { describe_shape } from "@/stores/field_shape";
import { is_plain_object } from "@/stores/json_types";
import type { Loss, Schema_Issue } from "@/stores/schema_drift";
import { validate_sections } from "@/stores/validate_sections";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";

describe("build_report", () => {
  test("demo data yields no items", () => {
    const report = build_report(validate_sections(generate_demo_data()).schema_issues);
    assert.equal(report.items.length, 0);
    assert.equal(report.truncated, false);
  });

  test("maps real drift into a request the server accepts, naming new fields only in known export terms", () => {
    const report = build_report(validate_sections(create_drifted_export()).schema_issues);
    const serialized = JSON.stringify(report);

    assert.ok(Report_Request_Schema.safeParse(report).success);
    assert.ok(is_valid_envelope(report.items));
    for (const item of report.items) assert.equal(check_report_item(item, report.schema_fp), "valid");

    for (const secret of ["alice", "Zorble", "zorble", "user_", "secret"]) {
      assert.ok(!serialized.includes(secret), secret);
    }

    assert.deepEqual(report.items, [
      { kind: "missing_section", section: "Comment", received: "array", loss: "all" },
      {
        kind: "invalid_subsection",
        section: "Direct Message",
        path: ["Direct Messages", "ChatHistory", "*", "[]", "Content"],
        received: "number",
        loss: "some",
        share: "some",
      },
      {
        kind: "invalid_subsection",
        section: "TikTok Shop",
        path: ["Order Dispute History", "OrderDisputeHistories"],
        received: "string",
        loss: "none",
      },
      {
        kind: "unknown_key",
        section: "Your Activity",
        path: ["Follower"],
        count: 1,
        name: "FollowerGroups",
        shape: {
          types: ["object"],
          fields: {
            "*": { types: ["array"], items: { types: ["object"], fields: { Username: { types: ["string"] } } } },
          },
        },
      },
      {
        kind: "unknown_key",
        section: "Your Activity",
        path: ["Follower"],
        count: 2,
        name: "New?",
        shape: { types: ["string", "number"] },
      },
      {
        kind: "invalid_subsection",
        section: "Your Activity",
        path: ["Watch History", "VideoList", "[]", "Date"],
        received: "number",
        loss: "some",
        share: "some",
      },
      { kind: "unknown_section", count: 1, name: "? Rewards", shape: { types: ["object"] } },
    ]);

    assert.deepEqual(
      report.items.flatMap((item) => [render_row(item), ...render_shape_lines(item)]),
      [
        "Comment: section missing (got array)",
        "Direct Message > Direct Messages > ChatHistory > * > [] > Content: expected string, got number in some items",
        "TikTok Shop > Order Dispute History > OrderDisputeHistories: expected array | object | null, got string",
        "Your Activity > Follower > FollowerGroups: new field",
        "    { *: { Username: string }[] }",
        "Your Activity > Follower > New?: 2 new fields, string | number",
        "Your Activity > Watch History > VideoList > [] > Date: expected string, got number in some items",
        "Top level > ? Rewards: new section, {}",
      ],
    );
  });

  test("subsections the export has empty are not reported, so the drift next to them is not cut off", () => {
    const data: Record<string, unknown> = generate_demo_data();
    for (const section of SECTION_NAMES) {
      if (section === "Your Activity") continue;
      const container = get_object_at(data, section);
      for (const subsection of Object.keys(container)) container[subsection] = {};
    }
    get_object_at(data, "Your Activity", "Watch History", "VideoList", 0).Date = 5;

    const report = build_report(validate_sections(data).schema_issues);
    assert.deepEqual(report.items, [
      {
        kind: "invalid_subsection",
        section: "Your Activity",
        path: ["Watch History", "VideoList", "[]", "Date"],
        received: "number",
        loss: "some",
        share: "some",
      },
    ]);
    assert.equal(report.truncated, false);
  });

  test("a subsection found elsewhere is one 'missing, but found' line that names only keys the app knows", () => {
    const data: Record<string, unknown> = generate_demo_data();
    const activity = get_object_at(data, "Your Activity");
    data["Zorble Stuff"] = { "Like List": activity["Like List"] };
    get_object_at(data, "Profile")["Favorite Sounds"] = [];
    data["Watch History"] = activity["Watch History"];
    delete activity["Like List"];
    delete activity["Favorite Sounds"];
    delete activity["Watch History"];

    const report = build_report(validate_sections(data).schema_issues);
    assert.ok(Report_Request_Schema.safeParse(report).success);
    for (const item of report.items) assert.equal(check_report_item(item, report.schema_fp), "valid");
    assert.ok(!JSON.stringify(report).includes("Zorble"));

    assert.deepEqual(
      report.items.map((item) => render_row(item)),
      [
        "Profile > Favorite Sounds: new field, []",
        "Your Activity > Favorite Sounds: missing, but found under Profile (format differs)",
        "Your Activity > Like List: missing, but found under an unrecognised top-level section (format matches)",
        "Your Activity > Watch History: missing, but found at the top level (format matches)",
        "Top level > ?: new section",
        "Top level > Watch History: new section",
      ],
    );
  });

  test("a section that moved whole is one line per subsection, saying where it went", () => {
    const data: Record<string, unknown> = generate_demo_data();
    data.Comments = data.Comment;
    delete data.Comment;

    const report = build_report(validate_sections(data).schema_issues);
    assert.deepEqual(report.items, [
      {
        kind: "found_elsewhere",
        section: "Comment",
        path: ["Comments"],
        found_in: "unrecognised_section",
        fits: true,
        loss: "none",
      },
      {
        kind: "unknown_section",
        count: 1,
        name: "Comments",
        shape: report.items.flatMap((item) => (item.kind === "unknown_section" && item.shape ? [item.shape] : []))[0],
      },
    ]);
  });

  test("keys that go by the same name in one place are one line, with a bucketed count", () => {
    const report = build_report([
      ...["AliceList", "BobList"].map((name) => unknown_key("Your Activity", ["Follower", name])),
      unknown_key("Your Activity", ["Following", "*"], 30),
      unknown_key("Your Activity", ["Reward History"]),
      unknown_key("Your Activity", ["Watch History", "VideoList", "[]", "Duration"]),
      unknown_key("Alice Rewards", []),
      unknown_key("Bob Rewards", []),
    ]);
    assert.deepEqual(
      report.items.map((item) => render_row(item)),
      [
        "Your Activity > Reward History: new field, string",
        "Your Activity > Follower > ?List: 2 new fields, string",
        "Your Activity > Following > *: 4 or more new fields, string",
        "Your Activity > Watch History > VideoList > [] > Duration: new field, string",
        "Top level > ? Rewards: 2 new sections, string",
      ],
    );
  });

  test("an object with many unknown keys is keyed by data, so none is named", () => {
    const data: Record<string, unknown> = generate_demo_data();
    const follower = get_object_at(data, "Your Activity", "Follower");
    for (let index = 0; index < 21; index++) follower[`Reward ${"abcdefghijklmnopqrstu"[index]}`] = index;

    const { items } = build_report(validate_sections(data).schema_issues);
    assert.deepEqual(items, [
      {
        kind: "unknown_key",
        section: "Your Activity",
        path: ["Follower"],
        count: 4,
        name: "*",
        shape: { types: ["number"] },
      },
    ]);
  });

  test("a report that is too long drops new content before anything that couldn't be read", () => {
    const shape = describe_shape(generate_demo_data()["App Settings"].Settings.SettingsMap);
    const new_fields = SECTION_NAMES.flatMap((section) =>
      ["Reward", "Reward List", "Reward History", "Reward Status"].map((name): Schema_Issue => {
        const issue = unknown_key(section, [name]);
        assert.ok(issue.kind === "unknown_key");
        return { ...issue, shape };
      }),
    );
    const last = invalid("Your Activity", ["Watch History", "VideoList", "[]", "Date"]);
    const { report, omitted_count } = build_report_details([...new_fields, last]);

    assert.ok(report.truncated);
    assert.equal(report.items.length + omitted_count, new_fields.length + 1);
    assert.ok(report.items.some((item) => item.kind === "invalid_subsection"));
    assert.ok(new TextEncoder().encode(JSON.stringify(report)).length <= MAX_REPORT_BYTES);
    const { body } = render_issue_document(
      merge_state(null, SECTION_NAMES.map(section_slug), report.items, "2026-12-07", "abc1234"),
    );
    assert.ok(!body.includes("rows not shown"), "a report of the maximum size is filed whole");
  });

  test("a report with too many lines drops new content, then what cost the app nothing", () => {
    const settings = Object.keys(TikTok_Data_Schema.shape["App Settings"].shape.Settings.shape.SettingsMap.shape)
      .filter((key) => !["Content Preferences", "Push Notification", "FamilyPairing", "ScreenTime"].includes(key))
      .filter((key) => key !== "Family Content Preferences");
    const lines = (received: "number" | "boolean" | "array", loss: Loss) =>
      settings.map((key) => invalid("App Settings", ["Settings", "SettingsMap", key], received, loss));
    const harmful = [...lines("number", "some"), ...lines("boolean", "all")];
    const harmless = lines("array", "none");
    const new_field = unknown_key("App Settings", ["Settings", "Reward"]);

    const { report } = build_report_details([new_field, ...harmless, ...harmful]);
    const kept = (loss: Loss) => report.items.filter((item) => "loss" in item && item.loss === loss).length;
    assert.equal(report.items.length, MAX_REPORT_ITEMS);
    assert.equal(kept("some") + kept("all"), harmful.length);
    assert.equal(kept("none"), MAX_REPORT_ITEMS - harmful.length);
  });

  test("parts that aren't in the export are left out, since somebody may have asked TikTok for only some data", () => {
    const data: Record<string, unknown> = generate_demo_data();
    delete data.Comment;
    delete get_object_at(data, "Your Activity")["Like List"];
    delete get_object_at(data, "Your Activity", "Watch History", "VideoList", 0).Date;
    const issues = validate_sections(data).schema_issues;

    assert.deepEqual(
      issues
        .filter((issue) => issue.received === "undefined")
        .map((issue) => [issue.section, ...issue.path].join(" > ")),
      ["Comment", "Your Activity > Like List", "Your Activity > Watch History > VideoList > [] > Date"],
    );
    assert.deepEqual(
      build_report(issues).items.map((item) => render_row(item)),
      ["Your Activity > Watch History > VideoList > [] > Date: expected string, got missing in some items"],
    );
  });

  test("six or more missing sections collapse into unrecognised_export", () => {
    const all_missing = SECTION_NAMES.map((section): Schema_Issue => ({
      section,
      kind: "missing_section",
      path: [],
      expected: ["object"],
      received: "null",
      loss: "all",
    }));
    const extra = unknown_key("Your Activity", ["Follower", "X"]);
    assert.deepEqual(build_report([...all_missing, extra]).items, [
      { kind: "unrecognised_export", sections_found: "0" },
    ]);
    assert.deepEqual(build_report(all_missing.slice(0, 6)).items, [
      { kind: "unrecognised_export", sections_found: "1-5" },
    ]);
    assert.equal(build_report(all_missing.slice(0, 5)).items.length, 5);
  });

  test("an invalid_subsection with an empty path becomes a missing section", () => {
    const issue: Schema_Issue = {
      section: "Post",
      kind: "invalid_subsection",
      path: [],
      expected: ["object"],
      received: "array",
      loss: "all",
    };
    assert.deepEqual(build_report([issue]).items, [
      { kind: "missing_section", section: "Post", received: "array", loss: "all" },
    ]);
  });

  test("leaves out items the server would reject", () => {
    const issues: Schema_Issue[] = [
      invalid("Your Activity", ["Watch History", "VideoList", "0", "Date"]),
      invalid("Your Activity", ["Collection", "*"]),
      invalid("Not A Section", ["X"]),
      unknown_key("Direct Message", ["Direct Messages", "ChatHistory", "alice"]),
      invalid("Your Activity", ["Watch History", "VideoList", "[]", "Date"], "string"),
    ];
    assert.deepEqual(build_report(issues).items, []);
  });

  test("caps at 50 items and marks the report truncated", () => {
    const issues = SECTION_NAMES.flatMap((section) =>
      collect_object_paths(TikTok_Data_Schema.shape[section]).map((path) => unknown_key(section, [...path, "X"])),
    );
    const report = build_report(issues);
    assert.ok(issues.length > 50);
    assert.equal(report.items.length, 50);
    assert.equal(report.truncated, true);
    assert.deepEqual(build_report_details(issues), { report, omitted_count: issues.length - 50 });
    assert.equal(build_report_details(issues.slice(0, 3)).omitted_count, 0);
    assert.ok(new TextEncoder().encode(JSON.stringify(report)).length <= MAX_REPORT_BYTES);
    assert.ok(Report_Request_Schema.safeParse(report).success);
    assert.deepEqual(
      report.items.map((item) => ("section" in item ? SECTION_NAMES.indexOf(item.section) : -1)),
      report.items.map((item) => ("section" in item ? SECTION_NAMES.indexOf(item.section) : -1)).sort((a, b) => a - b),
    );
  });
});

function create_drifted_export() {
  const data: Record<string, unknown> = generate_demo_data();
  get_object_at(data, "Your Activity", "Watch History", "VideoList", 0).Date = 5;
  const follower = get_object_at(data, "Your Activity", "Follower");
  follower.NewZorble = 1;
  follower.NewAlice = "x";
  follower.FollowerGroups = { alice: [{ Username: "secret" }], bob: [{ Username: "secret" }] };
  get_object_at(data, "TikTok Shop", "Order Dispute History").OrderDisputeHistories = "text";
  const chats = get_object_at(data, "Direct Message", "Direct Messages", "ChatHistory");
  const [first_chat] = Object.keys(chats);
  assert.ok(first_chat !== undefined, "the demo export has a chat");
  get_object_at(chats, first_chat, 0).Content = 3;
  data.Comment = [];
  data["Zorble Rewards"] = {};
  return data;
}

function get_object_at(root: unknown, ...path: (string | number)[]): Record<string, unknown> {
  const value = path.reduce<unknown>(
    (current, key) => (typeof current === "object" && current !== null ? Reflect.get(current, key) : undefined),
    root,
  );
  assert.ok(is_plain_object(value), `the demo export has an object at ${path.join(" > ")}`);
  return value;
}

function unknown_key(section: string, path: string[], count = 1): Schema_Issue {
  const name = path.at(-1) === "*" ? "*" : mask_field_name(path.at(-1) ?? section);
  return {
    section,
    kind: "unknown_key",
    path,
    expected: ["undefined"],
    received: "string",
    name,
    count,
    shape: { types: ["string"] },
  };
}

function invalid(
  section: string,
  path: string[],
  received: Schema_Issue["received"] = "number",
  loss: Loss = "all",
): Schema_Issue {
  return { section, kind: "invalid_subsection", path, expected: ["string"], received, loss };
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
    case "nullable":
    case "optional":
      return collect_object_paths((node as z.ZodNullable).unwrap() as z.ZodType, path);
    default:
      return [];
  }
}
