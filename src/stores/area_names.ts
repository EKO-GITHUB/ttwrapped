import { Text_Key } from "@/i18n/messages";
import { t } from "@/i18n/texts";
import { App_Data } from "@/types/App_Data_Schema";
import type { Schema_Issue } from "./schema_drift";

/** What the dashboard calls each part of an export. TikTok's own names are only in English. */
const AREA_NAMES: { [Section in keyof App_Data]: Record<keyof App_Data[Section], Text_Key> } = {
  "Ads and data": {
    "Ad Interests": "account.ads_interests_title",
    "Off TikTok Activity": "account.ads_activity_title",
  },
  "App Settings": {
    "Block List": "account.blocks_table_title",
    Settings: "account.settings_title",
  },
  Comment: { Comments: "activity.comments_all" },
  "Direct Message": { "Direct Messages": "activity.messages_title" },
  Post: {
    Posts: "activity.posts_all",
    "Recently Deleted Posts": "activity.deleted_posts_title",
  },
  Profile: { "Profile Info": "account.profile_title" },
  "TikTok Shop": {
    "Product Browsing History": "account.shop_viewed_table_title",
    "Shopping Cart List": "account.shop_cart_table_title",
  },
  "Tiktok Live": {
    "Go Live Settings": "account.live_settings_title",
    "Watch Live History": "account.live_table_title",
    "Watch Live Settings": "account.live_watch_settings_title",
  },
  "Your Activity": {
    "Activity Summary": "watching.totals_title",
    "Favorite Collection": "activity.likes_favorite_collections",
    "Favorite Effects": "activity.likes_favorite_effects",
    "Favorite Hashtags": "activity.hashtags_favorites",
    "Favorite Videos": "activity.likes_favorite_videos",
    Follower: "activity.followers_followers",
    Following: "activity.followers_following",
    Hashtag: "activity.hashtags_title",
    "Like List": "activity.likes_liked_videos",
    "Login History": "account.logins_title",
    Reposts: "activity.likes_reposts",
    Searches: "activity.searches_title",
    "Share History": "activity.likes_shares",
    "Watch History": "watching.history_title",
  },
};

/** A missing section is named by everything the app would have shown of it. */
export function name_areas(issues: Schema_Issue[]): string[] {
  const names = issues.flatMap(({ kind, section, path }) => {
    const areas: Record<string, Text_Key> = AREA_NAMES[section as keyof App_Data] ?? {};
    if (kind === "missing_section") return Object.values(areas).map((key) => t(key));
    const key = areas[path[0] ?? ""];
    return key ? t(key) : (path[0] ?? section);
  });
  return [...new Set(names)];
}
