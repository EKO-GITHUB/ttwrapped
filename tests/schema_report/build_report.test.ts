import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { z } from "zod";
import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import { build_report, build_report_details } from "@/lib/schema_report/build_report";
import { render_row } from "@/lib/schema_report/render_rows";
import { MAX_REPORT_BYTES, SECTION_NAMES } from "@/lib/schema_report/report_constants";
import { Report_Request_Schema, is_valid_envelope } from "@/lib/schema_report/report_wire_schema";
import { check_report_item } from "@/lib/schema_report/schema_walker";
import { type Schema_Issue, is_plain_object } from "@/stores/schema_drift";
import { validate_sections } from "@/stores/validate_sections";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";

describe("build_report", () => {
  test("demo data yields no items", () => {
    const report = build_report(validate_sections(generate_demo_data()).schema_issues);
    assert.equal(report.items.length, 0);
    assert.equal(report.truncated, false);
  });

  test("maps real drift into a request the server accepts, without unknown key names", () => {
    const report = build_report(validate_sections(create_drifted_export()).schema_issues);
    const serialized = JSON.stringify(report);

    assert.ok(Report_Request_Schema.safeParse(report).success);
    assert.ok(is_valid_envelope(report.items));
    for (const item of report.items) assert.equal(check_report_item(item, report.schema_fp), "valid");

    for (const secret of ["NewKey", "OtherKey", "Brand New", "also new", "alice", "user_"]) {
      assert.ok(!serialized.includes(secret), secret);
    }

    assert.deepEqual(report.items, [
      { kind: "missing_section", section: "Comment", received: "undefined" },
      {
        kind: "invalid_subsection",
        section: "Direct Message",
        path: ["Direct Messages", "ChatHistory", "*", "[]", "Content"],
        received: "number",
      },
      {
        kind: "invalid_subsection",
        section: "TikTok Shop",
        path: ["Current Payment Information", "PayCard"],
        received: "string",
      },
      { kind: "unknown_key", section: "Your Activity", path: ["Follower"], count: 2 },
      {
        kind: "invalid_subsection",
        section: "Your Activity",
        path: ["Watch History", "VideoList", "[]", "Date"],
        received: "number",
      },
      { kind: "unknown_section", count: 2 },
    ]);

    assert.deepEqual(
      report.items.map((item) => render_row(item)),
      [
        "Comment: section missing",
        "Direct Message > Direct Messages > ChatHistory > * > [] > Content: expected string, got number",
        "TikTok Shop > Current Payment Information > PayCard: expected array | object | null, got string",
        "Your Activity > Follower: 2 unrecognised fields",
        "Your Activity > Watch History > VideoList > [] > Date: expected string, got number",
        "Top level: 2 unrecognised sections",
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
      },
    ]);
    assert.equal(report.truncated, false);
  });

  test("a subsection found elsewhere is one 'missing, but found' line that names only keys the app knows", () => {
    const data: Record<string, unknown> = generate_demo_data();
    const activity = get_object_at(data, "Your Activity");
    data["Secret Stuff"] = { "Like List": activity["Like List"] };
    get_object_at(data, "Profile")["Favorite Sounds"] = [];
    data["Watch History"] = activity["Watch History"];
    delete activity["Like List"];
    delete activity["Favorite Sounds"];
    delete activity["Watch History"];

    const report = build_report(validate_sections(data).schema_issues);
    assert.ok(Report_Request_Schema.safeParse(report).success);
    for (const item of report.items) assert.equal(check_report_item(item, report.schema_fp), "valid");
    assert.ok(!JSON.stringify(report).includes("Secret"));

    assert.deepEqual(
      report.items.map((item) => render_row(item)),
      [
        "Profile: 1 unrecognised field",
        "Your Activity > Favorite Sounds: missing, but found under Profile (format differs)",
        "Your Activity > Like List: missing, but found under an unrecognised top-level section (format matches)",
        "Your Activity > Watch History: missing, but found at the top level (format matches)",
        "Top level: 2 unrecognised sections",
      ],
    );
  });

  test("a section that moved whole lists where its subsections went", () => {
    const data: Record<string, unknown> = generate_demo_data();
    data.Comments = data.Comment;
    delete data.Comment;

    const report = build_report(validate_sections(data).schema_issues);
    assert.deepEqual(report.items, [
      { kind: "missing_section", section: "Comment", received: "undefined" },
      {
        kind: "found_elsewhere",
        section: "Comment",
        path: ["Comments"],
        found_in: "unrecognised_section",
        fits: true,
      },
      { kind: "unknown_section", count: 1 },
    ]);
  });

  test("drops unknown key names and buckets counts per parent path", () => {
    const issues: Schema_Issue[] = [
      ...["A", "B", "C", "D", "E"].map((name) => unknown_key("Your Activity", ["Follower", name])),
      unknown_key("Your Activity", ["Follower", "*"]),
      unknown_key("Your Activity", ["Following", "*"]),
      unknown_key("Your Activity", ["Brand new subsection"]),
      unknown_key("Your Activity", ["Watch History", "VideoList", "[]", "Extra"]),
    ];
    const report = build_report(issues);
    assert.deepEqual(report.items, [
      { kind: "unknown_key", section: "Your Activity", path: [], count: 1 },
      { kind: "unknown_key", section: "Your Activity", path: ["Follower"], count: 4 },
      { kind: "unknown_key", section: "Your Activity", path: ["Following"], count: 4 },
      { kind: "unknown_key", section: "Your Activity", path: ["Watch History", "VideoList", "[]"], count: 1 },
    ]);
    assert.ok(!JSON.stringify(report).includes("Brand new subsection"));
  });

  test("keys whose names the store hides count as 4 or more, not as one", () => {
    const rows_for = (edit: (data: Record<string, unknown>, follower: Record<string, unknown>) => void) => {
      const data: Record<string, unknown> = generate_demo_data();
      edit(data, get_object_at(data, "Your Activity", "Follower"));
      return build_report(validate_sections(data).schema_issues).items.map((item) => render_row(item));
    };

    assert.deepEqual(
      rows_for((_data, follower) => ["NewA", "NewB", "NewC"].forEach((key) => (follower[key] = 1))),
      ["Your Activity > Follower: 3 unrecognised fields"],
    );
    assert.deepEqual(
      rows_for((_data, follower) => {
        for (let index = 0; index < 21; index++) follower[`NewKey${index}`] = index;
      }),
      ["Your Activity > Follower: 4 or more unrecognised fields"],
    );
    assert.deepEqual(
      rows_for((_data, follower) => ["1abc", "2abc"].forEach((key) => (follower[key] = 1))),
      ["Your Activity > Follower: 4 or more unrecognised fields"],
    );
    assert.deepEqual(
      rows_for((data) => {
        for (let index = 0; index < 30; index++) data[`Extra Section ${index}`] = {};
      }),
      ["Top level: 4 or more unrecognised sections"],
    );
  });

  test("maps unknown top-level keys to one unknown_section count", () => {
    const issues: Schema_Issue[] = ["Some Section", "Other", "*", "Fourth", "Fifth"].map((name) => ({
      section: name,
      kind: "unknown_key",
      path: [],
      expected: ["undefined"],
      received: "object",
    }));
    assert.deepEqual(build_report(issues).items, [{ kind: "unknown_section", count: 4 }]);
    assert.deepEqual(build_report(issues.slice(0, 1)).items, [{ kind: "unknown_section", count: 1 }]);
  });

  test("six or more missing sections collapse into unrecognised_export", () => {
    const all_missing = SECTION_NAMES.map((section): Schema_Issue => ({
      section,
      kind: "missing_section",
      path: [],
      expected: ["object"],
      received: "undefined",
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
    };
    assert.deepEqual(build_report([issue]).items, [{ kind: "missing_section", section: "Post", received: "array" }]);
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
  follower.NewKey = 1;
  follower.OtherKey = "x";
  get_object_at(data, "TikTok Shop", "Current Payment Information").PayCard = "card";
  const chats = get_object_at(data, "Direct Message", "Direct Messages", "ChatHistory");
  const [first_chat] = Object.keys(chats);
  assert.ok(first_chat !== undefined, "the demo export has a chat");
  get_object_at(chats, first_chat, 0).Content = 3;
  delete data.Comment;
  data["Brand New"] = {};
  data["also new"] = 1;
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

function unknown_key(section: string, path: string[]): Schema_Issue {
  return { section, kind: "unknown_key", path, expected: ["undefined"], received: "string" };
}

function invalid(section: string, path: string[], received: Schema_Issue["received"] = "number"): Schema_Issue {
  return { section, kind: "invalid_subsection", path, expected: ["string"], received };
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
