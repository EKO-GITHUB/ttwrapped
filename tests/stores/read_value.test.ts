import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { z } from "zod";
import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import { other_names } from "@/stores/constants";
import { get_def, read_value, tidy_value, to_loose_name } from "@/stores/read_value";
import {
  did_subsection_fall_back,
  get_areas_with_loss,
  get_expected_types,
  get_issue_loss,
} from "@/stores/schema_drift";
import { STAT_SLIDE_SOURCES, is_slide_lost } from "@/stores/slide_sources";
import { validate_sections } from "@/stores/validate_sections";
import { App_Data_Schema } from "@/types/App_Data_Schema";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";

const Entry_Schema = z.object({ Date: z.string(), Link: z.string().catch(""), Count: z.number().optional() });

describe("read_value", () => {
  test("leaves out entries without a field they need, unless that is most of them", () => {
    const list = z.array(Entry_Schema);
    const good = { Date: "a", Link: "b", Count: 1 };

    const some_bad = read_value(list, [good, { Link: "b" }, "text", good]);
    assert.deepEqual(some_bad.data, [good, good]);
    assert.deepEqual([...some_bad.lost], ["[]\u001fDate", "[]\u001fCount", "[]"]);

    const most_bad = read_value(list, [good, { Link: "b" }, { Link: "b" }]);
    assert.equal(most_bad.is_readable, false);
    assert.deepEqual(most_bad.data, []);
    assert.equal(read_value(list, []).is_readable, true);

    const map = read_value(z.record(z.string(), list), { a: [good], b: "text" });
    assert.deepEqual(map.data, { a: [good] });
  });

  test("shows the .catch() value or leaves out the optional field when one can't be read", () => {
    const { data, is_readable, lost } = read_value(Entry_Schema, { Date: "a", Link: null, Count: {} });
    assert.deepEqual(data, { Date: "a", Link: "", Count: undefined });
    assert.equal(is_readable, true);
    assert.deepEqual([...lost], ["Link", "Count"]);
  });

  test("reads a number written as text, and text from a number only where that is safe", () => {
    const schema = z.object({ Count: z.number(), Likes: z.coerce.string(), Date: z.string().catch("") });
    const { data, lost } = read_value(schema, { Count: "12", Likes: 34, Date: 1764979200 });
    assert.deepEqual(data, { Count: 12, Likes: "34", Date: "" });
    assert.deepEqual([...lost], ["Date"]);
    assert.equal(read_value(z.number(), "").is_readable, false);
    assert.equal(read_value(z.number(), "12 likes").is_readable, false);
  });
});

describe("tidy_value", () => {
  test("gives fields in another spelling or under another name the schema's name", () => {
    const schema = z.object({ Date: z.string(), Link: z.string(), UserName: z.string() });
    assert.deepEqual(tidy_value(schema, { date: "a", VideoLink: "b", "user name": "c", Other: "d" }), {
      Date: "a",
      Link: "b",
      UserName: "c",
      Other: "d",
    });
  });

  test("never replaces a field that is there", () => {
    const schema = z.object({ Date: z.string() });
    const both = { DATE: "a", Date: "b" };
    assert.deepEqual(tidy_value(schema, both), both);
    assert.deepEqual(tidy_value(schema, { DATE: "a", date: "b" }), { Date: "a", date: "b" });
  });

  test("leaves the keys of a map alone, since they are data", () => {
    const schema = z.record(z.string(), z.object({ Date: z.string() }));
    assert.deepEqual(tidy_value(schema, { date: { date: "a" } }), { date: { Date: "a" } });
  });
});

describe("App_Data_Schema", () => {
  test("asks only for what TikTok_Data_Schema describes, with the same types", () => {
    visit_both(App_Data_Schema, TikTok_Data_Schema, [], (app_node, node, path) => {
      const place = path.join(" > ");
      assert.ok(node, `${place} is in TikTok_Data_Schema`);
      if (get_def(app_node).type === "unknown") return;

      const types = get_expected_types(unwrap(app_node));
      const full_types = get_expected_types(node);
      assert.ok(types.length && types.every((type) => full_types.includes(type)), `${place} has the same type`);

      // Otherwise the app could lose the field without validation finding a difference, and nobody would know.
      const is_needed = !["optional", "catch"].includes(get_def(app_node).type);
      if (is_needed) assert.deepEqual(full_types, types, `${place} is needed, so it can't be optional`);
    });
  });

  test("no two fields next to each other, nor their other names, are spelled alike", () => {
    visit_both(TikTok_Data_Schema, TikTok_Data_Schema, [], (node, _, path) => {
      const def = get_def(unwrap(node));
      if (def.type !== "object") return;
      const spellings = Object.keys(def.shape).flatMap((name) => [name, ...(other_names.get(name) ?? [])]);
      const unique = new Set(spellings.map(to_loose_name));
      assert.equal(unique.size, spellings.length, path.join(" > "));
    });
  });
});

describe("what one odd field costs", () => {
  test("a field the app doesn't show costs nothing", () => {
    const data = generate_demo_data();
    for (const post of data.Post.Posts.VideoList) Reflect.deleteProperty(post, "AllowStickers");
    Reflect.set(data, "Location Review", []);

    const { schema_issues, post } = validate_sections(data);
    assert.equal(post?.Posts.VideoList.length, data.Post.Posts.VideoList.length);
    assert.deepEqual(schema_issues.map(get_issue_loss), ["none", "none"]);
    assert.deepEqual(get_skipped_slides(schema_issues), []);
  });

  test("an entry without a link is kept, and one without a date is the only one left out", () => {
    const data = generate_demo_data();
    const videos = data["Your Activity"]["Watch History"].VideoList;
    Reflect.set(videos[0]!, "Link", null);
    Reflect.deleteProperty(videos[1]!, "Date");

    const { schema_issues, your_activity } = validate_sections(data);
    const read = your_activity?.["Watch History"].VideoList;
    assert.equal(read?.length, videos.length - 1);
    assert.equal(read?.[0]?.Link, "");
    assert.deepEqual(get_areas_with_loss(schema_issues, "all"), []);
    assert.deepEqual(get_areas_with_loss(schema_issues, "some"), ["Watch History"]);
    assert.deepEqual(get_skipped_slides(schema_issues), []);
  });

  test("a field that is only spelled differently costs nothing and is no drift", () => {
    const data = generate_demo_data();
    const videos = data["Your Activity"]["Watch History"].VideoList;
    const respelled = videos.map(({ Date, Link }) => ({ date: Date, link: Link }));
    Reflect.set(data["Your Activity"]["Watch History"], "VideoList", respelled);

    const { schema_issues, your_activity } = validate_sections(data);
    assert.deepEqual(schema_issues, []);
    assert.deepEqual(your_activity?.["Watch History"].VideoList, videos);
  });

  test("personalized ads are left out when the export doesn't have them, and reported when unreadable", () => {
    const data = generate_demo_data();
    const settings = data["App Settings"].Settings.SettingsMap;
    Reflect.deleteProperty(settings, "Personalized Ads");

    const without = validate_sections(data);
    assert.deepEqual(without.schema_issues, []);
    assert.equal(without.app_settings?.Settings.SettingsMap["Personalized Ads"], undefined);
    assert.equal(without.app_settings?.Settings.SettingsMap["App Language"], settings["App Language"]);

    Reflect.set(settings, "Personalized Ads", 1);
    const unreadable = validate_sections(data);
    assert.deepEqual(unreadable.schema_issues.map(get_issue_loss), ["some"]);
    assert.equal(unreadable.app_settings?.Settings.SettingsMap["Personalized Ads"], undefined);
  });

  test("a date renamed beyond recognition loses the list, and only that", () => {
    const data = generate_demo_data();
    const renamed = data["Your Activity"]["Watch History"].VideoList.map(({ Date, Link }) => ({ SeenAt: Date, Link }));
    Reflect.set(data["Your Activity"]["Watch History"], "VideoList", renamed);

    const { schema_issues } = validate_sections(data);
    assert.deepEqual(get_areas_with_loss(schema_issues, "all"), ["Watch History"]);
    assert.deepEqual(get_areas_with_loss(schema_issues, "some"), []);
    assert.ok(!get_skipped_slides(schema_issues).includes("Likes"));
    assert.ok(get_skipped_slides(schema_issues).includes("Feed"));
  });
});

function get_skipped_slides(schema_issues: Parameters<typeof did_subsection_fall_back>[0]): string[] {
  return STAT_SLIDE_SOURCES.filter((slide) =>
    is_slide_lost(slide, (ref) => did_subsection_fall_back(schema_issues, ref)),
  ).map((slide) => slide.label);
}

/** Calls `on_node` with every node of `schema` and the node at the same place in `other`. */
function visit_both(
  schema: z.core.$ZodType,
  other: z.core.$ZodType | undefined,
  path: string[],
  on_node: (node: z.core.$ZodType, other: z.core.$ZodType | undefined, path: string[]) => void,
) {
  if (path.length) on_node(schema, other, path);
  const def = get_def(unwrap(schema));
  const other_def = other && get_def(unwrap(other));
  if (def.type === "object") {
    const other_shape = other_def?.type === "object" ? other_def.shape : {};
    for (const [key, child] of Object.entries(def.shape)) visit_both(child, other_shape[key], [...path, key], on_node);
  } else if (def.type === "array") {
    visit_both(def.element, other_def?.type === "array" ? other_def.element : undefined, [...path, "[]"], on_node);
  } else if (def.type === "record") {
    visit_both(def.valueType, other_def?.type === "record" ? other_def.valueType : undefined, [...path, "*"], on_node);
  }
}

function unwrap(schema: z.core.$ZodType): z.core.$ZodType {
  const def = get_def(schema);
  return def.type === "optional" || def.type === "nullable" || def.type === "catch" ? unwrap(def.innerType) : schema;
}
