import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import { newer_layout_locations, newer_layout_owners, section_configs } from "@/stores/constants";
import { did_subsection_fall_back, get_affected_areas, get_empty_areas, is_plain_object } from "@/stores/schema_drift";
import { STAT_SLIDE_SOURCES, STAT_SLIDE_SUBSECTIONS } from "@/stores/slide_sources";
import { validate_sections } from "@/stores/validate_sections";

type Export = Record<string, Record<string, unknown>>;

/** Where a real export in TikTok's newer layout (December 2026) keeps the subsections of the older layout. */
const NEWER_LAYOUT: Record<string, [string, string][]> = {
  "Your Activity": [
    ["Ads and data", "Ad Interests"],
    ["Ads and data", "Instant Form Ads Responses"],
    ["Ads and data", "Off TikTok Activity"],
  ],
  "Profile And Settings": [
    ["Profile", "AI-Moji"],
    ["Profile", "AISelfImage"],
    ["Profile", "Autofill"],
    ["App Settings", "Block List"],
    ["Your Activity", "Follower"],
    ["Your Activity", "Following"],
    ["Ads and data", "Off TikTok Activity"],
    ["Profile", "Profile Info"],
    ["App Settings", "Settings"],
  ],
  "Likes and Favorites": [
    ["Your Activity", "Collection"],
    ["Your Activity", "Favorite Collection"],
    ["Your Activity", "Favorite Comment"],
    ["Your Activity", "Favorite Effects"],
    ["Your Activity", "Favorite Hashtags"],
    ["Your Activity", "Favorite Location"],
    ["Your Activity", "Favorite Sounds"],
    ["Your Activity", "Favorite Videos"],
    ["Your Activity", "Like List"],
  ],
  "TikTok Live": [
    ["Tiktok Live", "Go Live History"],
    ["Tiktok Live", "Go Live Settings"],
    ["Tiktok Live", "Watch Live History"],
    ["Tiktok Live", "Watch Live Settings"],
  ],
  "Income+ Wallet": [["Income Plus Wallet Transactions", "Transaction History"]],
};

const OLDER_ONLY_SECTIONS = [
  "Ads and data",
  "App Settings",
  "Income Plus Wallet Transactions",
  "Profile",
  "Tiktok Live",
];

describe("validate_sections", () => {
  test("reads an older export without issues", () => {
    const result = validate_sections(create_older_export());
    assert.deepEqual(result.schema_issues, []);
    for (const config of section_configs) assert.equal(result[`${config.key}_is_valid`], true, config.data_key);
  });

  test("reads the same data from an export in the newer layout", () => {
    const older = create_older_export();
    const { schema_issues: older_issues, ...older_sections } = validate_sections(older);
    const { schema_issues, ...newer_sections } = validate_sections(to_newer_layout(older));

    assert.deepEqual(older_issues, []);
    assert.deepEqual(schema_issues, []);
    assert.deepEqual(newer_sections, older_sections);
  });

  test("reports unknown keys under a newer top-level key under the section that owns it", () => {
    const newer = to_newer_layout(create_older_export());
    newer["Profile And Settings"]!.ProfileViews = { ProfileViewList: [] };
    newer["Likes and Favorites"]!["Favorite Drama"] = {};

    const { schema_issues } = validate_sections(newer);
    assert.deepEqual(
      schema_issues.map(({ section, kind, path }) => ({ section, kind, path })),
      [
        { section: "Your Activity", kind: "unknown_key", path: ["Favorite Drama"] },
        { section: "Profile", kind: "unknown_key", path: ["ProfileViews"] },
      ],
    );
  });

  test("a section is missing only when none of its subsections is anywhere", () => {
    const newer = to_newer_layout(create_older_export());
    delete newer["Income+ Wallet"];
    delete newer["Likes and Favorites"];

    const result = validate_sections(newer);
    assert.equal(result.income_plus_wallet_transactions_is_valid, false);
    assert.equal(result.your_activity_is_valid, true);
    assert.deepEqual(
      result.schema_issues
        .filter((issue) => issue.kind !== "unknown_key")
        .map(({ section, kind, path }) => `${kind} ${section} ${path.join(" > ")}`)
        .sort(),
      [
        "missing_section Income Plus Wallet Transactions ",
        ...NEWER_LAYOUT["Likes and Favorites"]!.map(
          ([, subsection]) => `invalid_subsection Your Activity ${subsection}`,
        ),
      ].sort(),
    );
  });

  test("a subsection missing from its place is reported where it was found, and whether it still fits", () => {
    const older = create_older_export();
    const activity = older["Your Activity"]!;
    older.Likes = { "Like List": activity["Like List"] };
    older.Profile!["Favorite Sounds"] = [];
    older["Watch History"] = activity["Watch History"] as Record<string, unknown>;
    for (const subsection of ["Like List", "Favorite Sounds", "Watch History"]) delete activity[subsection];

    const { schema_issues } = validate_sections(older);
    assert.deepEqual(
      schema_issues
        .flatMap((issue) => (issue.kind === "found_elsewhere" ? [issue] : []))
        .map(({ section, path, found_in, fits, received }) => ({ section, path, found_in, fits, received })),
      [
        { section: "Your Activity", path: ["Favorite Sounds"], found_in: "Profile", fits: false, received: "array" },
        { section: "Your Activity", path: ["Like List"], found_in: "Likes", fits: true, received: "object" },
        { section: "Your Activity", path: ["Watch History"], found_in: null, fits: true, received: "object" },
      ],
    );
    assert.deepEqual(get_affected_areas(schema_issues), [
      "Your Activity › Favorite Sounds",
      "Your Activity › Like List",
      "Your Activity › Watch History",
    ]);
  });

  test("a section that moved whole is missing, with each subsection found where it went", () => {
    const newer = to_newer_layout(create_older_export());
    newer["Likes & Favorites"] = newer["Likes and Favorites"]!;
    delete newer["Likes and Favorites"];
    newer.Comments = newer.Comment!;
    delete newer.Comment;

    const { schema_issues, comment_is_valid } = validate_sections(newer);
    assert.equal(comment_is_valid, false);
    const found = schema_issues.flatMap((issue) => (issue.kind === "found_elsewhere" ? [issue] : []));
    assert.deepEqual(
      found.map(({ section, path, found_in }) => `${section} > ${path.join(" > ")} in ${found_in}`).sort(),
      [
        "Comment > Comments in Comments",
        ...NEWER_LAYOUT["Likes and Favorites"]!.map(([section, subsection]) => `${section} > ${subsection} in *`),
      ].sort(),
    );
    assert.ok(found.every((issue) => issue.fits));
  });

  test("accepts the null that newer exports write for an empty shopping cart", () => {
    const newer = to_newer_layout(create_older_export());
    newer["TikTok Shop"]!["Shopping Cart List"] = { ShoppingCart: null };

    const result = validate_sections(newer);
    assert.deepEqual(result.schema_issues, []);
    assert.equal(result.tiktok_shop?.["Shopping Cart List"].ShoppingCart, null);
  });

  test("accepts the null favorite effects and the missing location data some newer exports have", () => {
    const newer = to_newer_layout(create_older_export());
    newer["Likes and Favorites"]!["Favorite Effects"] = { FavoriteEffectsList: null };
    delete newer["Your Activity"]!["Most Recent Location Data"];

    const result = validate_sections(newer);
    assert.deepEqual(result.schema_issues, []);
    assert.equal(result.your_activity?.["Favorite Effects"].FavoriteEffectsList, null);
  });

  test("accepts the lists newer exports write as null and the subsections some leave out", () => {
    const newer = to_newer_layout(create_older_export());
    const profile_and_settings = newer["Profile And Settings"]!;
    profile_and_settings["Block List"] = {
      ...get_object(newer, "Profile And Settings", "Block List"),
      BlockList: null,
    };
    newer.Post!.Posts = { VideoList: null };
    newer["TikTok Shop"]!["Product Browsing History"] = { ProductBrowsingHistories: null };
    newer["Your Activity"]!.Hashtag = { HashtagList: null };
    delete newer["Your Activity"]!["Ad Interests"];
    delete newer["Your Activity"]!["Activity Summary"];

    const result = validate_sections(newer);
    assert.deepEqual(result.schema_issues, []);
    assert.equal(result.app_settings?.["Block List"].BlockList, null);
    assert.equal(result.post?.Posts.VideoList, null);
    assert.equal(result.tiktok_shop?.["Product Browsing History"].ProductBrowsingHistories, null);
    assert.equal(result.your_activity?.Hashtag.HashtagList, null);
    assert.equal(result.ads_and_data?.["Ad Interests"], undefined);
    assert.equal(result.your_activity?.["Activity Summary"], undefined);
  });

  test("knows the fields newer exports add, except one whose name can't be a schema key", () => {
    const newer = to_newer_layout(create_older_export());
    Object.assign(get_object(newer, "Profile And Settings", "Settings", "SettingsMap"), {
      "Autofill contact information": "",
      "Autofill payment information": "",
      FamilyPairing: [{}],
      ScreenTime: null,
      "Who can see your following list:": "",
    });
    Object.assign(get_object(newer, "Profile And Settings", "Profile Info", "ProfileMap"), {
      accountRegion: "",
      fundraiser: "",
    });
    for (const comment of get_list(newer, "Comment", "Comments", "CommentsList")) {
      Object.assign(comment, { video: "", sticker: "", originalPostUrl: "", "original post link": "" });
    }
    for (const post of get_list(newer, "Post", "Posts", "VideoList")) Object.assign(post, { NumberOfCollections: "" });

    const { schema_issues } = validate_sections(newer);
    assert.deepEqual(
      schema_issues.map(({ section, kind, path }) => ({ section, kind, path })),
      [{ section: "App Settings", kind: "unknown_key", path: ["Settings", "SettingsMap", "*"] }],
    );
  });

  test("reads a subsection the export has as {} as empty, skipping its slides without reporting drift", () => {
    const newer = to_newer_layout(create_older_export());
    newer.Comment!.Comments = {};
    newer["Your Activity"]!["Watch History"] = {};

    const result = validate_sections(newer);
    assert.deepEqual(
      result.schema_issues.map(({ section, kind, path }) => ({ section, kind, path })),
      [
        { section: "Comment", kind: "empty_subsection", path: ["Comments"] },
        { section: "Your Activity", kind: "empty_subsection", path: ["Watch History"] },
      ],
    );
    assert.deepEqual(result.comment?.Comments, { App: 0, CommentsList: [] });
    assert.deepEqual(result.your_activity?.["Watch History"], { VideoList: [] });
    assert.deepEqual(get_affected_areas(result.schema_issues), []);
    assert.equal(did_subsection_fall_back(result.schema_issues, { section: "Comment", subsection: "Comments" }), true);
    assert.equal(did_subsection_fall_back(result.schema_issues, { section: "Post", subsection: "Posts" }), false);
    assert.deepEqual(get_empty_areas(result.schema_issues, STAT_SLIDE_SUBSECTIONS), [
      "Comment › Comments",
      "Your Activity › Watch History",
    ]);
  });

  test("an export with every subsection empty skips every slide and has nothing unreadable", () => {
    const newer = to_newer_layout(create_older_export());
    for (const container of Object.values(newer)) {
      for (const subsection of Object.keys(container)) container[subsection] = {};
    }

    const { schema_issues } = validate_sections(newer);
    assert.ok(schema_issues.every((issue) => issue.kind === "empty_subsection"));
    assert.deepEqual(get_affected_areas(schema_issues), []);
    assert.ok(
      STAT_SLIDE_SOURCES.every((slide) => slide.depends_on.some((ref) => did_subsection_fall_back(schema_issues, ref))),
    );
    assert.equal(get_empty_areas(schema_issues, STAT_SLIDE_SUBSECTIONS).length, 7);
  });

  test("a subsection with content in a later place wins over an empty one", () => {
    const older = create_older_export();
    const newer = to_newer_layout(older);
    newer["Your Activity"]!["Off TikTok Activity"] = {};

    const result = validate_sections(newer);
    assert.deepEqual(result.schema_issues, []);
    assert.deepEqual(result.ads_and_data?.["Off TikTok Activity"], older["Ads and data"]!["Off TikTok Activity"]);
  });

  test("every top-level key of the newer layout is reported under a section", () => {
    const sections = new Set<string>(section_configs.map((config) => config.data_key));
    for (const moved of Object.values(newer_layout_locations)) {
      for (const keys of Object.values(moved)) {
        for (const key of keys ?? []) assert.ok(sections.has(key) || key in newer_layout_owners, key);
      }
    }
  });
});

/** The demo export without what newer exports leave out (and older exports may have), so both layouts hold the same data. */
function create_older_export(): Export {
  const data = structuredClone(generate_demo_data()) as unknown as Export;
  delete data["App Settings"]!.UserThirdPlatformInformation;
  delete data["Tiktok Live"]!["Watch Live Comment"];
  for (const comment of get_list(data, "Comment", "Comments", "CommentsList")) delete comment.url;
  return data;
}

function to_newer_layout(older: Export): Export {
  const newer = structuredClone(older);
  for (const section of OLDER_ONLY_SECTIONS) delete newer[section];
  for (const [key, moved] of Object.entries(NEWER_LAYOUT)) {
    const container = newer[key] ?? {};
    for (const [section, subsection] of moved) {
      container[subsection] = structuredClone(older[section]![subsection]);
      if (section === "Your Activity") delete newer[section]![subsection];
    }
    newer[key] = container;
  }
  return newer;
}

function get_list(data: Export, ...path: string[]): Record<string, unknown>[] {
  const value = get_value(data, path);
  assert.ok(Array.isArray(value), path.join(" > "));
  return value.filter(is_plain_object);
}

function get_object(data: Export, ...path: string[]): Record<string, unknown> {
  const value = get_value(data, path);
  assert.ok(is_plain_object(value), path.join(" > "));
  return value;
}

function get_value(data: Export, path: string[]): unknown {
  return path.reduce<unknown>((current, key) => (is_plain_object(current) ? current[key] : undefined), data);
}
