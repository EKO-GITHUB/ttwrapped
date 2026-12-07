import type { App_Data } from "@/types/App_Data_Schema";
import type { TikTok_Data } from "@/types/TikTok_Data_Schema";
import type { Data_Section_Key } from "./types";

/** The store field of each section the app shows. */
export const section_configs: { key: Data_Section_Key; data_key: keyof App_Data }[] = [
  { key: "ads_and_data", data_key: "Ads and data" },
  { key: "app_settings", data_key: "App Settings" },
  { key: "comment", data_key: "Comment" },
  { key: "direct_message", data_key: "Direct Message" },
  { key: "post", data_key: "Post" },
  { key: "profile", data_key: "Profile" },
  { key: "tiktok_shop", data_key: "TikTok Shop" },
  { key: "tiktok_live", data_key: "Tiktok Live" },
  { key: "your_activity", data_key: "Your Activity" },
];

/**
 * Other names TikTok has used for a section, subsection or field, by its name in the schema. Each is read wherever the
 * schema has the name and the export doesn't, so when TikTok renames something, add its new name here. Names that
 * differ only in case, spaces or punctuation are recognised without being listed.
 *
 * Listed so far: the names of exports from 2022 to early 2025.
 */
export const other_names = new Map<string, string[]>([
  ["Direct Message", ["Direct Messages"]],
  ["Post", ["Video"]],
  ["TikTok Shop", ["Tiktok Shopping"]],
  ["Your Activity", ["Activity"]],

  ["Block List", ["Block"]],
  ["Direct Messages", ["Chat History"]],
  ["Follower", ["Follower List"]],
  ["Following", ["Following List"]],
  ["Posts", ["Videos"]],
  ["Profile Info", ["Profile Information"]],
  ["Searches", ["Search History"]],
  ["Watch History", ["Video Browsing History"]],

  ["Link", ["VideoLink"]],
  ["link", ["VideoLink"]],
]);

type Newer_Layout_Locations = {
  [S in keyof TikTok_Data]?: { [K in keyof TikTok_Data[S] & string]?: string[] };
};

/**
 * TikTok's newer export layout (first seen in December 2026) regroups the sections above. For each subsection it
 * moved, the top-level keys newer exports keep it under, in order of preference. Validation reads a subsection from
 * its own section first, so older exports work unchanged. Subsections not listed stay in their own section.
 */
export const newer_layout_locations: Newer_Layout_Locations = {
  "Ads and data": {
    "Ad Interests": ["Your Activity"],
    "Instant Form Ads Responses": ["Your Activity"],
    "Off TikTok Activity": ["Your Activity", "Profile And Settings"],
  },
  "App Settings": {
    "Block List": ["Profile And Settings"],
    Settings: ["Profile And Settings"],
  },
  "Income Plus Wallet Transactions": {
    "Coin Purchase History": ["Income+ Wallet"],
    "Transaction History": ["Income+ Wallet"],
  },
  Profile: {
    "AI-Moji": ["Profile And Settings"],
    AISelfImage: ["Profile And Settings"],
    Autofill: ["Profile And Settings"],
    "Profile Info": ["Profile And Settings"],
    ProfileViews: ["Profile And Settings"],
  },
  "Tiktok Live": {
    "Go Live History": ["TikTok Live"],
    "Go Live Settings": ["TikTok Live"],
    "Watch Live Comment": ["TikTok Live"],
    "Watch Live History": ["TikTok Live"],
    "Watch Live Settings": ["TikTok Live"],
  },
  "Your Activity": {
    Collection: ["Likes and Favorites"],
    "Favorite Collection": ["Likes and Favorites"],
    "Favorite Comment": ["Likes and Favorites"],
    "Favorite Drama": ["Likes and Favorites"],
    "Favorite Effects": ["Likes and Favorites"],
    "Favorite Hashtags": ["Likes and Favorites"],
    "Favorite Location": ["Likes and Favorites"],
    "Favorite Movies and TV": ["Likes and Favorites"],
    "Favorite Playlists": ["Likes and Favorites"],
    "Favorite Sounds": ["Likes and Favorites"],
    "Favorite Videos": ["Likes and Favorites"],
    Follower: ["Profile And Settings"],
    Following: ["Profile And Settings"],
    "Like List": ["Likes and Favorites"],
  },
};

/** The section that unrecognised keys directly under a top-level key only the newer layout has are reported under. */
export const newer_layout_owners: Record<string, keyof TikTok_Data> = {
  "Income+ Wallet": "Income Plus Wallet Transactions",
  "Likes and Favorites": "Your Activity",
  "Profile And Settings": "Profile",
  "TikTok Live": "Tiktok Live",
};
