import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import { newer_layout_locations, newer_layout_owners, section_configs } from "@/stores/constants";
import { is_plain_object } from "@/stores/json_types";
import { did_subsection_fall_back, get_areas_with_loss, get_empty_areas } from "@/stores/schema_drift";
import { STAT_SLIDE_SOURCES, STAT_SLIDE_SUBSECTIONS, is_slide_lost } from "@/stores/slide_sources";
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
    for (const { key, data_key } of section_configs) assert.equal(result[`${key}_is_valid`], true, data_key);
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
    newer["Profile And Settings"]!.ProfileBadges = { BadgeList: [{ Date: "", Zorble: 1 }, { Date: null }] };
    newer["Likes and Favorites"]!["Favorite Zorbles"] = {};

    assert.deepEqual(validate_sections(newer).schema_issues, [
      {
        section: "Your Activity",
        kind: "unknown_key",
        path: ["Favorite Zorbles"],
        under: "Likes and Favorites",
        name: "Favorite ?",
        count: 1,
        expected: ["undefined"],
        received: "object",
        shape: { types: ["object"] },
      },
      {
        section: "Profile",
        kind: "unknown_key",
        path: ["ProfileBadges"],
        under: "Profile And Settings",
        name: "ProfileBadges",
        count: 1,
        expected: ["undefined"],
        received: "object",
        shape: {
          types: ["object"],
          fields: {
            BadgeList: {
              types: ["array"],
              items: {
                types: ["object"],
                fields: { "*": { types: ["string", "number", "null"] } },
              },
            },
          },
        },
      },
    ]);
  });

  test("a section is missing only when none of its subsections is anywhere", () => {
    const newer = to_newer_layout(create_older_export());
    delete newer["Income+ Wallet"];
    delete newer["Likes and Favorites"];

    const result = validate_sections(newer);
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

  test("a subsection TikTok moved is read where it went if everything the app needs is there, and reported", () => {
    const older = create_older_export();
    const activity = older["Your Activity"]!;
    older.Likes = { "Like List": activity["Like List"] };
    const like_count = get_list(older, "Your Activity", "Like List", "ItemFavoriteList").length;
    older.Profile!["Favorite Sounds"] = [];
    older.Profile!["Favorite Effects"] = [];
    older["Watch History"] = activity["Watch History"] as Record<string, unknown>;
    for (const subsection of ["Like List", "Favorite Effects", "Favorite Sounds", "Watch History"]) {
      delete activity[subsection];
    }

    const { schema_issues, your_activity } = validate_sections(older);
    assert.deepEqual(
      schema_issues
        .flatMap((issue) => (issue.kind === "found_elsewhere" ? [issue] : []))
        .map(({ path, found_in, fits, received, loss }) => [path[0], found_in, fits, received, loss]),
      [
        ["Favorite Effects", "Profile", false, "array", "all"],
        ["Favorite Sounds", "Profile", false, "array", "none"],
        ["Like List", "Likes", true, "object", "none"],
        ["Watch History", null, true, "object", "none"],
      ],
    );
    assert.deepEqual(get_areas_with_loss(schema_issues, "all"), ["Favorite effects"]);
    assert.equal(your_activity?.["Like List"].ItemFavoriteList.length, like_count);
    assert.ok(your_activity?.["Watch History"].VideoList.length);
  });

  test("a section TikTok renamed is read through its subsections", () => {
    const newer = to_newer_layout(create_older_export());
    newer["Likes & Favorites"] = newer["Likes and Favorites"]!;
    delete newer["Likes and Favorites"];
    newer.Comments = newer.Comment!;
    delete newer.Comment;

    const { schema_issues, comment_is_valid } = validate_sections(newer);
    assert.equal(comment_is_valid, true);
    assert.deepEqual(get_areas_with_loss(schema_issues, "all"), []);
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

  test("reads null for any list or map as an empty one, since TikTok writes it when there is nothing in it", () => {
    const newer = to_newer_layout(create_older_export());
    for (const container of Object.values(newer)) {
      for (const subsection of Object.values(container)) {
        if (!is_plain_object(subsection)) continue;
        for (const [key, value] of Object.entries(subsection)) {
          if (Array.isArray(value) || key === "ChatHistory" || key === "WatchLiveMap") subsection[key] = null;
        }
      }
    }

    const result = validate_sections(newer);
    assert.deepEqual(result.schema_issues, []);
    assert.deepEqual(result.ads_and_data?.["Off TikTok Activity"].OffTikTokActivityDataList, []);
    assert.deepEqual(result.app_settings?.["Block List"].BlockList, []);
    assert.deepEqual(result.post?.Posts.VideoList, []);
    assert.deepEqual(result.your_activity?.["Watch History"].VideoList, []);
    assert.deepEqual(result.direct_message?.["Direct Messages"].ChatHistory, {});
    assert.deepEqual(result.tiktok_live?.["Watch Live History"].WatchLiveMap, {});
  });

  test("reads null lists inside list items and maps too, and reports every other null", () => {
    const newer = to_newer_layout(create_older_export());
    newer["TikTok Live"]!["Watch Live History"] = {
      WatchLiveMap: { "1": { Comments: null, Questions: null, WatchTime: "", Link: "" } },
    };
    get_list(newer, "Your Activity", "Searches", "SearchList")[0]!.SearchTerm = null;

    const result = validate_sections(newer);
    assert.deepEqual(result.tiktok_live?.["Watch Live History"].WatchLiveMap["1"]?.Comments, []);
    assert.deepEqual(
      result.schema_issues.map(({ kind, path, received }) => ({ kind, path, received })),
      [{ kind: "invalid_subsection", path: ["Searches", "SearchList", "[]", "SearchTerm"], received: "null" }],
    );
  });

  test("accepts the subsections some newer exports leave out", () => {
    const newer = to_newer_layout(create_older_export());
    for (const subsection of ["Ad Interests", "Activity Summary", "Most Recent Location Data"]) {
      delete newer["Your Activity"]![subsection];
    }

    const result = validate_sections(newer);
    assert.deepEqual(result.schema_issues, []);
    assert.equal(result.ads_and_data?.["Ad Interests"], undefined);
    assert.equal(result.your_activity?.["Activity Summary"], undefined);
  });

  test("knows the fields newer exports add", () => {
    const newer = to_newer_layout(create_older_export());
    Object.assign(get_object(newer, "Profile And Settings", "Settings", "SettingsMap"), {
      "Autofill contact information": "",
      "Autofill payment information": "",
      FamilyPairing: [{ FPAccountType: "", LinkedAccountUsername: "" }],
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

    assert.deepEqual(validate_sections(newer).schema_issues, []);
  });

  test("knows the subsections newer exports add, and where they are", () => {
    const newer = to_newer_layout(create_older_export());
    const message = { Date: "", From: "", Content: "" };
    const tako_messages = [
      { Date: "", Content: { You: { Message: "" } } },
      { Date: "", Content: { Tako: { Message: "", "Post link": [""] } } },
    ];
    Object.assign(newer["Direct Message"]!, {
      AiReplySetting: { AiReplySetting: null },
      "Group Chat": { GroupChat: { "a group": [message] } },
      "Tako Chat History": { TakoChatHistoryList: [{ "Chat Title": "", Messages: tako_messages }] },
    });
    newer["Income+ Wallet"]!["Coin Purchase History"] = { CoinPurchaseHistoryList: null };
    newer.Post!.Story = {};
    Object.assign(newer["Profile And Settings"]!, {
      "Close Friends List": { CloseFriendsList: null },
      ProfileViews: { ProfileViewList: [{ Date: "", Username: "" }] },
      "User Mute List": { UserMuteList: [{ createDate: "", username: "", mutedContent: null }] },
    });
    newer["TikTok Shop"]!.TikTokFavoriteItem = { TikTokFavoriteItemResult: { TikTokFavoriteItemList: null } };
    Object.assign(newer["Your Activity"]!, {
      "Ads Visit History": { AdsVisitHistoryList: [{ CreateTime: "", AdTitle: "", AdLink: "" }] },
      "Mini Drama Watch History": {},
      Reposts: { RepostList: [{ Date: "", Link: "" }] },
      Stickers: { StickerList: [{ Link: "", CreationTime: "" }] },
    });
    Object.assign(newer["Likes and Favorites"]!, {
      "Favorite Drama": {},
      "Favorite Movies and TV": { FavoriteMoviesAndTVList: [] },
      "Favorite Playlists": { FavoritePlaylistList: [] },
    });

    assert.deepEqual(
      validate_sections(newer).schema_issues.map(({ kind, path }) => [kind, path]),
      [
        ["empty_subsection", ["Favorite Drama"]],
        ["empty_subsection", ["Mini Drama Watch History"]],
      ],
    );
  });

  test("describes contents of lists and maps the schema accepts without describing them", () => {
    const newer = to_newer_layout(create_older_export());
    newer.Post!.Story = { StoryList: [{ Date: "", Likes: 3 }, { Date: "" }] };
    newer["TikTok Shop"]!["Order Dispute History"] = { OrderDisputeHistories: [{ ReviewText: "secret" }] };

    const { schema_issues } = validate_sections(newer);
    assert.deepEqual(get_areas_with_loss(schema_issues, "all"), []);
    assert.deepEqual(
      schema_issues.map((issue) => [issue.kind, issue.path, "shape" in issue && issue.shape]),
      [
        [
          "undescribed",
          ["Story"],
          {
            types: ["object"],
            fields: {
              StoryList: {
                types: ["array"],
                items: {
                  types: ["object"],
                  fields: { Date: { types: ["string"] }, Likes: { types: ["number", "undefined"] } },
                },
              },
            },
          },
        ],
        [
          "undescribed",
          ["Order Dispute History", "OrderDisputeHistories"],
          { types: ["array"], items: { types: ["object"], fields: { ReviewText: { types: ["string"] } } } },
        ],
      ],
    );
  });

  test("says whether a mismatch is in every item or only some, with every type received", () => {
    const older = create_older_export();
    for (const item of get_list(older, "Your Activity", "Like List", "ItemFavoriteList")) delete item.link;
    const [first, second, third] = get_list(older, "Your Activity", "Searches", "SearchList");
    first!.SearchTerm = null;
    second!.SearchTerm = null;
    third!.SearchTerm = { Text: "secret" };

    assert.deepEqual(
      validate_sections(older).schema_issues.map((issue) => {
        assert.ok(issue.kind === "invalid_subsection");
        return [issue.path.at(-1), issue.received, issue.share, issue.shape];
      }),
      [
        ["link", "undefined", "every", undefined],
        ["SearchTerm", "null", "some", undefined],
        ["SearchTerm", "object", "some", { types: ["object"], fields: { Text: { types: ["string"] } } }],
      ],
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
    assert.deepEqual(result.comment?.Comments, { CommentsList: [] });
    assert.deepEqual(result.your_activity?.["Watch History"], { VideoList: [] });
    assert.deepEqual(get_areas_with_loss(result.schema_issues, "all"), []);
    assert.equal(did_subsection_fall_back(result.schema_issues, { section: "Comment", subsection: "Comments" }), true);
    assert.equal(did_subsection_fall_back(result.schema_issues, { section: "Post", subsection: "Posts" }), false);
    assert.deepEqual(get_empty_areas(result.schema_issues, STAT_SLIDE_SUBSECTIONS), ["Comments", "Watch History"]);
  });

  test("an export with every subsection empty skips every slide and has nothing unreadable", () => {
    const newer = to_newer_layout(create_older_export());
    for (const container of Object.values(newer)) {
      for (const subsection of Object.keys(container)) container[subsection] = {};
    }

    const { schema_issues } = validate_sections(newer);
    assert.ok(schema_issues.every((issue) => issue.kind === "empty_subsection"));
    assert.deepEqual(get_areas_with_loss(schema_issues, "all"), []);
    assert.ok(
      STAT_SLIDE_SOURCES.every((slide) => is_slide_lost(slide, (ref) => did_subsection_fall_back(schema_issues, ref))),
    );
    assert.equal(get_empty_areas(schema_issues, STAT_SLIDE_SUBSECTIONS).length, 8);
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
