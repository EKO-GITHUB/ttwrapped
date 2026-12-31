import { z } from "zod";

/**
 * The fields of an export the app shows, and nothing else. Only this decides what loads (`read_value` in
 * src/stores/read_value.ts); TikTok_Data_Schema describes whole exports, to notice when TikTok changes its format.
 *
 * - A plain field is needed: without it, the list entry it is in is left out, or the whole subsection.
 * - `.catch(...)` is what the app shows when the field can't be read.
 * - `.optional()` is for what the app leaves out when it can't be read or the export doesn't have it.
 * - Text isn't read from a number, since a date that became a timestamp would be wrong as text. `count_text` is.
 */

const text = z.string().catch("");
const count_text = z.coerce.string().catch("");
const text_list = z.array(z.string()).catch(() => []);

const Off_TikTok_Activity_Schema = z.object({ TimeStamp: z.string(), Source: text, Event: text });

const User_Schema = z.object({ UserName: z.string(), Date: text });

const Settings_Map_Schema = z.object({
  "Allow DownLoad": text,
  "Allow Others to Find Me": text,
  "Allow Reuse of Content": text,
  "App Language": text,
  "Content Preferences": z
    .object({
      "Keyword filters for videos in Following feed": text_list,
      "Keyword filters for videos in For You feed": text_list,
    })
    .catch(() => ({
      "Keyword filters for videos in Following feed": [],
      "Keyword filters for videos in For You feed": [],
    })),
  "Filter Comments": text,
  "Personalized Ads": z.string().optional(),
  "Private Account": text,
  "Suggest your account to Facebook friends": text,
  "Suggest your account to contacts": text,
  "Suggest your account to people who open or send links to you": text,
  "Web Language": text,
  "Who Can Duet With Me": text,
  "Who Can Post Comments": text,
  "Who Can Send Me Message": text,
  "Who Can Stitch with your videos": text,
  "Who Can View Videos I Liked": text,
});

const Comment_Item_Schema = z.object({
  date: z.string(),
  comment: text,
  originalPostUrl: z.string().optional(),
  "original post link": z.string().optional(),
  url: z.string().optional(),
});

const Direct_Message_Item_Schema = z.object({ Date: z.string(), From: text, Content: text });

const Post_Item_Schema = z.object({
  Date: z.string(),
  Link: text,
  Likes: count_text,
  WhoCanView: text,
  AllowComments: text,
  AllowStitches: text,
  AllowDuets: text,
  Sound: text,
  Location: text,
  Title: text,
  CoverImage: text,
});

const Platform_Info_Schema = z.object({ Name: text, Platform: z.string(), Description: text, "Profile Photo": text });

const Profile_Map_Schema = z.object({
  PlatformInfo: z.array(Platform_Info_Schema).catch(() => []),
  aiSelf: text,
  bioDescription: text,
  birthDate: text,
  displayName: text,
  emailAddress: text,
  followerCount: z.number().optional(),
  followingCount: z.number().optional(),
  inferredGender: text,
  instagramLink: text,
  lemon8Link: text,
  likesReceived: count_text,
  profilePhoto: text,
  telephoneNumber: text,
  userName: text,
  youtubeLink: text,
});

const Product_Browsing_History_Item_Schema = z.object({
  product_name: z.string(),
  shop_name: text,
  browsing_date: text,
});

const Shopping_Cart_Item_Schema = z.object({
  ProductName: z.string(),
  ShopName: text,
  SkuCount: z.number().catch(1),
  CreateTime: text,
});

const Go_Live_Settings_Map_Schema = z.object({
  "Allow agencies to find and invite you": text,
  "Allow others to invite you to co-host in LIVE": text,
  "Allow people to send and receive comments during your LIVE": text,
  "Allow suggested LIVE hosts to invite you to co-host in LIVE": text,
  "Allow viewers to request to go LIVE with you": text,
  "Allow viewers to see and send questions and answers in your LIVE": text,
  "Allow viewers to send you gifts during your LIVE": text,
  "Hide comments that contain the following keywords from your LIVE": text_list,
  "Hide potential spam or offensive comments from your LIVE": text,
  "Show your username and gift information in features with ranking lists": text,
});

const Watched_Live_Schema = z.object({
  WatchTime: z.string(),
  Comments: z
    .array(z.object({ CommentContent: z.string(), CommentTime: text, RawTime: z.number().catch(0) }))
    .catch(() => []),
});

const Activity_Summary_Map_Schema = z.object({
  videosCommentedOnSinceAccountRegistration: z.number(),
  videosSharedSinceAccountRegistration: z.number(),
  videosWatchedToTheEndSinceAccountRegistration: z.number(),
});

const Login_History_Item_Schema = z.object({
  Date: z.string(),
  IP: text,
  DeviceModel: text,
  DeviceSystem: text,
  NetworkType: text,
  Carrier: text,
});

const Share_Schema = z.object({ Date: z.string(), SharedContent: text, Link: text, Method: text });

const Your_Activity_Schema = z.object({
  "Activity Summary": z.object({ ActivitySummaryMap: Activity_Summary_Map_Schema }).optional(),
  "Favorite Collection": z.object({ FavoriteCollectionList: z.array(z.unknown()) }),
  "Favorite Effects": z.object({ FavoriteEffectsList: z.array(z.unknown()) }),
  "Favorite Hashtags": z.object({ FavoriteHashtagList: z.array(z.unknown()) }),
  "Favorite Videos": z.object({ FavoriteVideoList: z.array(z.object({ Date: z.string(), Link: text })) }),
  Follower: z.object({ FansList: z.array(User_Schema) }),
  Following: z.object({ Following: z.array(User_Schema) }),
  Hashtag: z.object({ HashtagList: z.array(z.object({ HashtagName: z.string(), HashtagLink: text })) }),
  "Like List": z.object({ ItemFavoriteList: z.array(z.object({ date: z.string(), link: text })) }),
  "Login History": z.object({ LoginHistoryList: z.array(Login_History_Item_Schema) }),
  Reposts: z.object({ RepostList: z.array(z.object({ Date: z.string(), Link: text })) }).optional(),
  Searches: z.object({ SearchList: z.array(z.object({ SearchTerm: z.string(), Date: text })) }),
  "Share History": z.object({ ShareHistoryList: z.array(Share_Schema) }),
  "Watch History": z.object({ VideoList: z.array(z.object({ Date: z.string(), Link: text })) }),
});

export const App_Data_Schema = z.object({
  "Ads and data": z.object({
    "Ad Interests": z.object({ AdInterestCategories: z.string() }).optional(),
    "Off TikTok Activity": z.object({ OffTikTokActivityDataList: z.array(Off_TikTok_Activity_Schema) }),
  }),
  "App Settings": z.object({
    "Block List": z.object({ BlockList: z.array(User_Schema) }),
    Settings: z.object({ SettingsMap: Settings_Map_Schema }),
  }),
  Comment: z.object({
    Comments: z.object({ CommentsList: z.array(Comment_Item_Schema) }),
  }),
  "Direct Message": z.object({
    "Direct Messages": z.object({ ChatHistory: z.record(z.string(), z.array(Direct_Message_Item_Schema)) }),
  }),
  Post: z.object({
    Posts: z.object({ VideoList: z.array(Post_Item_Schema) }),
    "Recently Deleted Posts": z.object({ PostList: z.array(z.unknown()) }),
  }),
  Profile: z.object({
    "Profile Info": z.object({ ProfileMap: Profile_Map_Schema }),
  }),
  "TikTok Shop": z.object({
    "Product Browsing History": z.object({ ProductBrowsingHistories: z.array(Product_Browsing_History_Item_Schema) }),
    "Shopping Cart List": z.object({ ShoppingCart: z.array(Shopping_Cart_Item_Schema) }),
  }),
  "Tiktok Live": z.object({
    "Go Live Settings": z.object({ SettingsMap: Go_Live_Settings_Map_Schema }),
    "Watch Live History": z.object({ WatchLiveMap: z.record(z.string(), Watched_Live_Schema) }),
    "Watch Live Settings": z.object({ WatchLiveSettingsMap: z.object({ app: text, web: text }) }),
  }),
  "Your Activity": Your_Activity_Schema,
});

export type App_Data = z.infer<typeof App_Data_Schema>;

export type Ads_And_Data = App_Data["Ads and data"];
export type App_Settings = App_Data["App Settings"];
export type Comment = App_Data["Comment"];
export type Direct_Message = App_Data["Direct Message"];
export type Post = App_Data["Post"];
export type Profile = App_Data["Profile"];
export type TikTok_Shop = App_Data["TikTok Shop"];
export type Tiktok_Live = App_Data["Tiktok Live"];
export type Your_Activity = App_Data["Your Activity"];

export type AdInterests = NonNullable<Ads_And_Data["Ad Interests"]>;
export type Off_TikTok_Activity_DataList = z.infer<typeof Off_TikTok_Activity_Schema>;
export type Block_List_Item = z.infer<typeof User_Schema>;
export type Comment_Item = z.infer<typeof Comment_Item_Schema>;
export type Direct_Message_Item = z.infer<typeof Direct_Message_Item_Schema>;
export type Post_Item = z.infer<typeof Post_Item_Schema>;
export type Product_Browsing_History_Item = z.infer<typeof Product_Browsing_History_Item_Schema>;
export type Shopping_Cart_Item = z.infer<typeof Shopping_Cart_Item_Schema>;
export type Login_History_Item = z.infer<typeof Login_History_Item_Schema>;
export type Live_Stream = z.infer<typeof Watched_Live_Schema> & { stream_id: string };
