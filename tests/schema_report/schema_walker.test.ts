import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { z } from "zod";
import { SECTION_NAMES } from "@/lib/schema_report/report_constants";
import { type Report_Item, Report_Item_Schema, is_valid_envelope } from "@/lib/schema_report/report_wire_schema";
import {
  assert_walker_supports_schema,
  check_report_item,
  describe_expected,
  fnv1a_64,
  resolve_path,
  schema_fingerprint,
} from "@/lib/schema_report/schema_walker";
import {
  Profile_Schema,
  TikTok_Data_Schema,
  Watch_History_Item_Schema,
  Watch_History_Schema,
  Your_Activity_Schema,
} from "@/types/TikTok_Data_Schema";

const fp = schema_fingerprint();

describe("schema walker", () => {
  test("supports every node type in the real schema", () => {
    assert.doesNotThrow(() => assert_walker_supports_schema());
  });

  test("every schema key is publishable verbatim", () => {
    const keys = collect_keys(TikTok_Data_Schema);
    assert.ok(keys.length > 200);
    for (const key of keys) assert.match(key, /^[A-Za-z0-9 _-]{1,95}:?$/, key);
  });

  test("SECTION_NAMES follows schema key order", () => {
    assert.deepEqual(SECTION_NAMES, Object.keys(TikTok_Data_Schema.shape));
    assert.equal(SECTION_NAMES.length, 11);
  });

  test("fails closed on unsupported node types and unpublishable keys", () => {
    const with_enum = z.object({ Section: z.object({ Mode: z.enum(["a", "b"]) }) });
    const with_literal = z.object({ Section: z.object({ Kind: z.literal("x") }) });
    const with_bad_key = z.object({ Section: z.object({ "bad<key>": z.string() }) });
    assert.throws(() => assert_walker_supports_schema(with_enum), /unsupported node type "enum"/);
    assert.throws(() => assert_walker_supports_schema(with_literal), /unsupported node type "literal"/);
    assert.throws(() => assert_walker_supports_schema(with_bad_key), /unpublishable key/);
  });

  test("FNV-1a 64 matches the reference vectors", () => {
    assert.equal(fnv1a_64(""), "cbf29ce484222325");
    assert.equal(fnv1a_64("a"), "af63dc4c8601ec8c");
    assert.match(fp, /^[0-9a-f]{16}$/);
    assert.equal(schema_fingerprint(), fp);
  });

  test("describes expected types in a fixed order", () => {
    const disputes = resolve_path("TikTok Shop", ["Order Dispute History", "OrderDisputeHistories"]);
    assert.ok(disputes);
    assert.equal(describe_expected(disputes), "array | object | null");
    const date = resolve_path("Your Activity", ["Watch History", "VideoList", "[]", "Date"]);
    assert.ok(date);
    assert.equal(describe_expected(date), "string");
  });
});

describe("check_report_item accepts real drift", () => {
  test("Your Activity > Watch History > VideoList > [] > Date, received number", () => {
    const item: Report_Item = {
      kind: "invalid_subsection",
      section: "Your Activity",
      path: ["Watch History", "VideoList", "[]", "Date"],
      received: "number",
    };
    assert.equal(check_report_item(item, fp), "valid");
  });

  test("TikTok Shop > Order Dispute History > OrderDisputeHistories, received string", () => {
    const item: Report_Item = {
      kind: "invalid_subsection",
      section: "TikTok Shop",
      path: ["Order Dispute History", "OrderDisputeHistories"],
      received: "string",
    };
    assert.equal(check_report_item(item, fp), "valid");
  });

  test("an unknown_key under Follower", () => {
    const item: Report_Item = { kind: "unknown_key", section: "Your Activity", path: ["Follower"], count: 2 };
    assert.equal(check_report_item(item, fp), "valid");
  });

  test("record and array positions resolve only through their own markers", () => {
    const chat_content: Report_Item = {
      kind: "invalid_subsection",
      section: "Direct Message",
      path: ["Direct Messages", "ChatHistory", "*", "[]", "Content"],
      received: "number",
    };
    assert.equal(check_report_item(chat_content, fp), "valid");
  });

  test("a section that is there, but not as an object", () => {
    const item: Report_Item = { kind: "missing_section", section: "Comment", received: "null" };
    assert.equal(check_report_item(item, fp), "valid");
  });
});

describe("check_report_item rejects forged paths", () => {
  const cases: [string, Report_Item][] = [
    [
      "index 0 instead of []",
      {
        kind: "invalid_subsection",
        section: "Your Activity",
        path: ["Watch History", "VideoList", "0", "Date"],
        received: "number",
      },
    ],
    [
      "* on an object",
      { kind: "invalid_subsection", section: "Your Activity", path: ["Watch History", "*"], received: "number" },
    ],
    [
      "a raw record key",
      {
        kind: "invalid_subsection",
        section: "Direct Message",
        path: ["Direct Messages", "ChatHistory", "Chat History with alice:", "[]", "Content"],
        received: "number",
      },
    ],
    [
      "a segment below an unknown node",
      { kind: "invalid_subsection", section: "Your Activity", path: ["Collection", "*", "Name"], received: "string" },
    ],
    [
      "a path ending at an unknown node",
      { kind: "invalid_subsection", section: "Your Activity", path: ["Collection", "*"], received: "string" },
    ],
    ["__proto__", { kind: "invalid_subsection", section: "Your Activity", path: ["__proto__"], received: "string" }],
    [
      "constructor",
      { kind: "invalid_subsection", section: "Your Activity", path: ["constructor"], received: "string" },
    ],
    [
      "toString below an object",
      { kind: "unknown_key", section: "Your Activity", path: ["Follower", "toString"], count: 1 },
    ],
    [
      "unknown_key under a record",
      { kind: "unknown_key", section: "Direct Message", path: ["Direct Messages", "ChatHistory"], count: 1 },
    ],
    [
      "unknown_key under a union of collections",
      {
        kind: "unknown_key",
        section: "TikTok Shop",
        path: ["Order Dispute History", "OrderDisputeHistories"],
        count: 1,
      },
    ],
    [
      "into a union without a matching option",
      {
        kind: "invalid_subsection",
        section: "TikTok Shop",
        path: ["Order Dispute History", "OrderDisputeHistories", "Number"],
        received: "string",
      },
    ],
  ];

  for (const [name, item] of cases) {
    test(name, () => assert.equal(check_report_item(item, fp), "invalid"));
  }

  test("the wire schema rejects unpublishable segments and section names", () => {
    const segments = ["@x", "#1", "__proto__", "Dätum", "", "a".repeat(97), "<b>", "a`b", "x\ny"];
    for (const segment of segments) {
      const item = { kind: "unknown_key", section: "Your Activity", path: [segment], count: 1 };
      assert.equal(Report_Item_Schema.safeParse(item).success, false, JSON.stringify(segment));
    }
    for (const section of ["constructor", "__proto__", "your activity", "Your Activity "]) {
      const item = { kind: "missing_section", section, received: "null" };
      assert.equal(Report_Item_Schema.safeParse(item).success, false, section);
    }
  });

  test("the wire schema rejects extra properties, names and object-typed missing sections", () => {
    const extra = { kind: "unknown_key", section: "Your Activity", path: ["Follower"], count: 1, names: ["x"] };
    const object_missing = { kind: "missing_section", section: "Comment", received: "object" };
    const top_level_with_section = { kind: "unknown_section", section: "Comment", count: 1 };
    assert.equal(Report_Item_Schema.safeParse(extra).success, false);
    assert.equal(Report_Item_Schema.safeParse(object_missing).success, false);
    assert.equal(Report_Item_Schema.safeParse(top_level_with_section).success, false);
  });

  test("envelope: more than 5 missing sections, duplicates and a non-solo unrecognised_export", () => {
    const missing = SECTION_NAMES.slice(0, 6).map((section): Report_Item => ({
      kind: "missing_section",
      section,
      received: "undefined",
    }));
    assert.equal(is_valid_envelope(missing.slice(0, 5)), true);
    assert.equal(is_valid_envelope(missing), false);

    const follower: Report_Item = { kind: "unknown_key", section: "Your Activity", path: ["Follower"], count: 1 };
    assert.equal(is_valid_envelope([follower, { ...follower, count: 2 }]), false);
    const comment_null: Report_Item = { kind: "missing_section", section: "Comment", received: "null" };
    const comment_array: Report_Item = { kind: "missing_section", section: "Comment", received: "array" };
    assert.equal(is_valid_envelope([comment_null, comment_array]), false);
    assert.equal(
      is_valid_envelope([
        { kind: "unknown_section", count: 1 },
        { kind: "unknown_section", count: 2 },
      ]),
      false,
    );
    assert.equal(is_valid_envelope([{ kind: "unrecognised_export", sections_found: "0" }, follower]), false);
    assert.equal(is_valid_envelope([{ kind: "unrecognised_export", sections_found: "0" }]), true);
  });
});

describe("check_report_item on new content", () => {
  const field: Extract<Report_Item, { kind: "unknown_key" }> = {
    kind: "unknown_key",
    section: "Your Activity",
    path: [],
    count: 1,
    name: "Reward History",
    shape: { types: ["object"], fields: { RewardList: { types: ["array"], items: { types: ["string"] } } } },
  };
  const section: Report_Item = { kind: "unknown_section", count: 1, name: "? Rewards", shape: { types: ["object"] } };
  const contents: Report_Item = {
    kind: "undescribed",
    section: "Post",
    path: ["Story"],
    shape: { types: ["object"], fields: { StoryList: { types: ["array"] } } },
  };

  test("accepts names and contents made of known export terms", () => {
    for (const item of [
      field,
      section,
      contents,
      { ...field, under: "Likes and Favorites" },
      { ...field, name: "*" },
    ]) {
      assert.ok(Report_Item_Schema.safeParse(item).success, JSON.stringify(item));
      assert.equal(check_report_item(item, fp), "valid", JSON.stringify(item));
    }
  });

  test("rejects free text in a name or anywhere in the contents", () => {
    const nested = (name: string): Report_Item => ({
      ...contents,
      shape: { types: ["array"], items: { types: ["object"], fields: { [name]: { types: ["string"] } } } },
    });
    for (const name of ["alice", "Visit evil site", "Reward alice", "reWARDlist zz"]) {
      assert.equal(check_report_item({ ...field, name }, fp), "invalid", name);
      assert.equal(check_report_item({ kind: "unknown_section", count: 1, name }, fp), "invalid", name);
      assert.equal(check_report_item(nested(name), fp), "invalid", name);
    }
    for (const name of ["evil.com", "@alice", "a`b", "<b>", "x\ny", "", "Reward1", "a".repeat(97)]) {
      assert.equal(Report_Item_Schema.safeParse({ ...field, name }).success, false, name);
      assert.equal(Report_Item_Schema.safeParse(nested(name)).success, false, name);
    }
  });

  test("rejects a place, path or share the app could not have reported", () => {
    const date: Report_Item = { kind: "invalid_subsection", section: "Post", path: ["Posts"], received: "string" };
    const cases: Report_Item[] = [
      { ...field, under: "Income+ Wallet" },
      { ...field, under: "Likes and Favorites", path: ["Follower"] },
      { ...contents, path: ["Posts"] },
      { ...contents, path: ["Posts", "VideoList"] },
      { ...date, share: "every" },
      { ...date, shape: { types: ["object"] } },
    ];
    for (const item of cases) assert.equal(check_report_item(item, fp), "invalid", JSON.stringify(item));
  });

  test("is stale when the client's fingerprint differs", () => {
    for (const item of [field, section, contents]) assert.equal(check_report_item(item, "0000000000000000"), "stale");
  });
});

describe("check_report_item on a subsection found elsewhere", () => {
  const found = (found_in: string, subsection = "Like List"): Report_Item => ({
    kind: "found_elsewhere",
    section: "Your Activity",
    path: [subsection],
    found_in,
    fits: true,
  });

  test("valid under a key the app does not look in, under an unrecognised key, or at the top level", () => {
    for (const found_in of ["Profile", "Profile And Settings", "unrecognised_section", "top_level"]) {
      assert.equal(check_report_item(found(found_in), fp), "valid", found_in);
    }
  });

  test("stale where the newer layout already looks, or when the client's fingerprint differs", () => {
    assert.equal(check_report_item(found("Likes and Favorites"), fp), "stale");
    assert.equal(check_report_item(found("Profile"), "0000000000000000"), "stale");
  });

  test("invalid in its own section, for a name that is not one of its subsections, or where that name belongs", () => {
    assert.equal(check_report_item(found("Your Activity"), fp), "invalid");
    assert.equal(check_report_item(found("Profile", "Comments"), fp), "invalid");
    assert.equal(check_report_item(found("Profile", "Follower List"), fp), "invalid");

    const shared = TikTok_Data_Schema.extend({ Profile: Profile_Schema.extend({ "Like List": z.object({}) }) });
    assert.equal(check_report_item(found("Profile"), schema_fingerprint(shared), shared), "invalid");
  });

  test("the wire schema names only keys the app knows and takes a single subsection", () => {
    const valid = found("Income+ Wallet");
    assert.ok(Report_Item_Schema.safeParse(valid).success);
    assert.ok(!Report_Item_Schema.safeParse({ ...valid, found_in: "Secret Section" }).success);
    assert.ok(!Report_Item_Schema.safeParse({ ...valid, path: ["Like List", "ItemFavoriteList"] }).success);
    assert.ok(!Report_Item_Schema.safeParse({ ...valid, fits: "yes" }).success);
  });
});

describe("stale handling", () => {
  test("an item the schema now accepts is stale", () => {
    const fixed_schema = TikTok_Data_Schema.extend({
      "Your Activity": Your_Activity_Schema.extend({
        "Watch History": Watch_History_Schema.extend({
          VideoList: z.array(Watch_History_Item_Schema.extend({ Date: z.union([z.string(), z.number()]) })),
        }),
      }),
    });
    const item: Report_Item = {
      kind: "invalid_subsection",
      section: "Your Activity",
      path: ["Watch History", "VideoList", "[]", "Date"],
      received: "number",
    };
    assert.equal(check_report_item(item, fp), "valid");
    assert.equal(check_report_item(item, schema_fingerprint(fixed_schema), fixed_schema), "stale");
  });

  test("a null list or map is stale, because the app reads it as empty", () => {
    const at = (section: "Post" | "Direct Message", path: string[]): Report_Item => ({
      kind: "invalid_subsection",
      section,
      path,
      received: "null",
    });
    assert.equal(check_report_item(at("Post", ["Posts", "VideoList"]), fp), "stale");
    assert.equal(check_report_item(at("Direct Message", ["Direct Messages", "ChatHistory"]), fp), "stale");
    assert.equal(check_report_item(at("Post", ["Posts"]), fp), "valid");
  });

  test("a part that isn't in the export is stale, a field missing inside one isn't", () => {
    const section: Report_Item = { kind: "missing_section", section: "Comment", received: "undefined" };
    const subsection: Report_Item = {
      kind: "invalid_subsection",
      section: "Your Activity",
      path: ["Like List"],
      received: "undefined",
    };
    const field: Report_Item = { ...subsection, path: ["Watch History", "VideoList"] };
    assert.equal(check_report_item(section, fp), "stale");
    assert.equal(check_report_item(subsection, fp), "stale");
    assert.equal(check_report_item(field, fp), "valid");
  });

  test("an unrecognised export is stale from a tab of an earlier version, which counted parts that aren't there", () => {
    const item: Report_Item = { kind: "unrecognised_export", sections_found: "1-5" };
    assert.equal(check_report_item(item, fp), "valid");
    assert.equal(check_report_item(item, "0000000000000000"), "stale");
  });

  test("count-only items are stale when the client's fingerprint differs", () => {
    const item: Report_Item = { kind: "unknown_key", section: "Your Activity", path: ["Follower"], count: 1 };
    assert.equal(check_report_item(item, "0000000000000000"), "stale");
    assert.equal(check_report_item({ kind: "unknown_section", count: 1 }, "0000000000000000"), "stale");
    assert.equal(check_report_item({ kind: "unknown_section", count: 1 }, fp), "valid");
  });

  test("a schema change changes the fingerprint", () => {
    const changed = TikTok_Data_Schema.extend({ Comment: z.object({ Comments: z.string() }) });
    assert.notEqual(schema_fingerprint(changed), fp);
  });
});

function collect_keys(node: z.ZodType): string[] {
  switch (node.def.type) {
    case "object":
      return Object.entries((node as z.ZodObject).shape).flatMap(([key, child]) => [
        key,
        ...collect_keys(child as z.ZodType),
      ]);
    case "array":
      return collect_keys((node as z.ZodArray).element as z.ZodType);
    case "record":
      return collect_keys((node as z.ZodRecord).valueType as z.ZodType);
    case "nullable":
    case "optional":
      return collect_keys((node as z.ZodNullable).unwrap() as z.ZodType);
    case "union":
      return (node as z.ZodUnion).options.flatMap((option) => collect_keys(option as z.ZodType));
    default:
      return [];
  }
}
