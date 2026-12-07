import { z } from "zod";
import {
  Ads_And_Data_Schema,
  App_Settings_Schema,
  Comment_Schema,
  Direct_Message_Schema,
  Income_Plus_Wallet_Transactions_Schema,
  Location_Review_Schema,
  Post_Schema,
  Profile_Schema,
  TikTok_Data,
  TikTok_Shop_Schema,
  Tiktok_Live_Schema,
  Your_Activity_Schema,
} from "@/types/TikTok_Data_Schema";
import { Data_Section_Key } from "./types";

export type Section_Config = {
  key: Data_Section_Key;
  data_key: keyof TikTok_Data;
  schema: z.ZodObject<z.core.$ZodShape>;
};

export const section_configs: Section_Config[] = [
  { key: "ads_and_data", data_key: "Ads and data", schema: Ads_And_Data_Schema },
  { key: "app_settings", data_key: "App Settings", schema: App_Settings_Schema },
  { key: "comment", data_key: "Comment", schema: Comment_Schema },
  { key: "direct_message", data_key: "Direct Message", schema: Direct_Message_Schema },
  {
    key: "income_plus_wallet_transactions",
    data_key: "Income Plus Wallet Transactions",
    schema: Income_Plus_Wallet_Transactions_Schema,
  },
  { key: "location_review", data_key: "Location Review", schema: Location_Review_Schema },
  { key: "post", data_key: "Post", schema: Post_Schema },
  { key: "profile", data_key: "Profile", schema: Profile_Schema },
  { key: "tiktok_shop", data_key: "TikTok Shop", schema: TikTok_Shop_Schema },
  { key: "tiktok_live", data_key: "Tiktok Live", schema: Tiktok_Live_Schema },
  { key: "your_activity", data_key: "Your Activity", schema: Your_Activity_Schema },
];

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
