import { z } from "zod";

// A list or map (z.array, z.record) needs no .nullable(): TikTok writes null for any that has nothing in it, and
// validation reads that as empty (tidy_value in src/stores/read_value.ts).

// Fields that were empty (null) in every export seen so far. The app never reads them and their populated
// shape is unknown, so accept null or any list/collection instead of guessing item schemas. Once one has contents,
// pnpm schema:check and format reports list their structure: replace this with it.
const Unseen_Collection_Schema = z.union([z.array(z.unknown()), z.record(z.string(), z.unknown())]).nullable();

// Newer exports also hold the data of the person's Lemon8 account, next to the same kind of data from TikTok. The app
// doesn't read it. The "8" in these names is a guess: the report they are known from (issue #13) had it masked.

// ============================================================================
// Ads and data
// ============================================================================

export const AdInterests_Schema = z.object({
  AdInterestCategories: z.string(),
});

export const InstantFormAdsResponses_Schema = z.object({
  ResponsesList: Unseen_Collection_Schema,
});

export const Off_TikTok_Activity_DataList_Schema = z.object({
  TimeStamp: z.string(),
  Source: z.string(),
  Event: z.string(),
});

export const Off_TikTok_Activity_Schema = z.object({
  OffTikTokActivityDataList: z.array(Off_TikTok_Activity_DataList_Schema),
});

export const Ads_And_Data_Schema = z.object({
  /** Left out of some newer exports. */
  "Ad Interests": AdInterests_Schema.optional(),
  "Instant Form Ads Responses": InstantFormAdsResponses_Schema,
  "Off TikTok Activity": Off_TikTok_Activity_Schema,
});

// ============================================================================
// App Settings
// ============================================================================

export const Block_List_Item_Schema = z.object({
  Date: z.string(),
  UserName: z.string(),
});

export const Block_List_Schema = z.object({
  App: z.number(),
  BlockList: z.array(Block_List_Item_Schema),
});

export const Content_Preferences_Schema = z.object({
  "Keyword filters for videos in Following feed": z.array(z.string()),
  "Keyword filters for videos in For You feed": z.array(z.string()),
  "Video Languages Preferences": z.array(z.string()),
});

export const Push_Notification_Schema = z.object({
  "Desktop notification": z.string(),
  "New Comments on My Video": z.string(),
  "New Fans": z.string(),
  "New Likes on My Video": z.string(),
});

export const Family_Pairing_Item_Schema = z.object({
  FPAccountType: z.string(),
  LinkedAccountUsername: z.string(),
});

export const Screen_Time_Item_Schema = z.object({
  DailyScreenTimeLimit: z.string(),
  DailyScreenTimeToggleStatus: z.string(),
  SleepHoursDuration: z.string(),
  SleepHoursToggleStatus: z.string(),
  WeeklyScreenTimeUpdatesToggleStatus: z.string(),
});

export const Settings_Map_Schema = z.object({
  "Allow DownLoad": z.string(),
  "Allow Others to Find Me": z.string(),
  "Allow Reuse of Content": z.string(),
  "App Language": z.string(),
  "Content Preferences": Content_Preferences_Schema,
  "Family Content Preferences": z.record(z.string(), z.unknown()),
  "Filter Comments": z.string(),
  Interests: z.string(),
  /** Left out of some newer exports, with nothing in its place (issue #14). */
  "Personalized Ads": z.string().optional(),
  "Private Account": z.string(),
  "Push Notification": Push_Notification_Schema,
  "Suggest your account to Facebook friends": z.string(),
  "Suggest your account to contacts": z.string(),
  "Suggest your account to people who open or send links to you": z.string(),
  "Web Language": z.string(),
  "Who Can Duet With Me": z.string(),
  "Who Can Post Comments": z.string(),
  "Who Can Send Me Message": z.string(),
  "Who Can Stitch with your videos": z.string(),
  "Who Can View Videos I Liked": z.string(),
  /** Newer exports add the fields below; the app doesn't read them. */
  "Autofill contact information": z.string().optional(),
  "Autofill payment information": z.string().optional(),
  FamilyPairing: z.array(Family_Pairing_Item_Schema).optional(),
  ScreenTime: z.array(Screen_Time_Item_Schema).optional(),
  "Who can see your following list:": z.string().optional(),
});

export const Settings_Schema = z.object({
  App: z.number(),
  SettingsMap: Settings_Map_Schema,
});

export const App_Settings_Schema = z.object({
  "Block List": Block_List_Schema,
  Settings: Settings_Schema,
  /** Left out of newer exports, which list connected platforms in Profile Info > ProfileMap > PlatformInfo. */
  UserThirdPlatformInformation: z.record(z.string(), z.unknown()).optional(),
});

// ============================================================================
// Comment
// ============================================================================

export const Comment_Item_Schema = z.object({
  date: z.string(),
  comment: z.string(),
  photo: z.string(),
  /** Left out of newer exports. */
  url: z.string().optional(),
  /** Newer exports add the fields below. The app reads only the two links to the post. */
  video: z.string().optional(),
  sticker: z.string().optional(),
  originalPostUrl: z.string().optional(),
  "original post link": z.string().optional(),
});

export const Comments_Schema = z.object({
  App: z.number(),
  CommentsList: z.array(Comment_Item_Schema),
});

export const Lemon8_Comments_Schema = z.object({
  App: z.number(),
  Lemon8CommentsList: z.array(z.unknown()),
});

export const Comment_Schema = z.object({
  Comments: Comments_Schema,
  /** Added by newer exports; the app doesn't read it. */
  "Lemon8 Comments": Lemon8_Comments_Schema.optional(),
});

// ============================================================================
// Direct Message
// ============================================================================

export const Direct_Message_Item_Schema = z.object({
  Date: z.string(),
  From: z.string(),
  Content: z.string(),
});

export const Chat_History_Schema = z.record(z.string(), z.array(Direct_Message_Item_Schema));

export const Direct_Messages_Schema = z.object({
  ChatHistory: Chat_History_Schema,
});

export const AI_Reply_Setting_Schema = z.object({
  AiReplySetting: Unseen_Collection_Schema,
});

export const Group_Chat_Schema = z.object({
  GroupChat: Chat_History_Schema,
});

/** Chats with Tako, TikTok's AI assistant. A message holds either Tako's side or the user's. */
export const Tako_Message_Schema = z.object({
  Date: z.string(),
  Content: z.object({
    Tako: z
      .object({
        Message: z.string(),
        "Post link": z.array(z.string()).optional(),
        Video: z.array(z.string()).optional(),
      })
      .optional(),
    You: z.object({ Message: z.string(), Photo: z.array(z.string()).optional() }).optional(),
  }),
});

export const Tako_Chat_Schema = z.object({
  "Chat Title": z.string(),
  Messages: z.array(Tako_Message_Schema),
});

export const Tako_Chat_History_Schema = z.object({
  TakoChatHistoryList: z.array(Tako_Chat_Schema),
});

export const Lemon8_Chat_History_Schema = z.object({
  App: z.number(),
  Lemon8ChatHistoryList: z.array(z.unknown()),
});

export const Direct_Message_Schema = z.object({
  "Direct Messages": Direct_Messages_Schema,
  /** Newer exports add the subsections below; the app doesn't read them. */
  AiReplySetting: AI_Reply_Setting_Schema.optional(),
  BusinessInstantReplySetting: Unseen_Collection_Schema.optional(),
  "Group Chat": Group_Chat_Schema.optional(),
  "Lemon8 Chat History": Lemon8_Chat_History_Schema.optional(),
  "Tako Chat History": Tako_Chat_History_Schema.optional(),
});

// ============================================================================
// Income Plus Wallet Transactions
// ============================================================================

export const Transaction_History_Schema = z.object({
  TransactionsList: Unseen_Collection_Schema,
});

export const Coin_Purchase_Item_Schema = z.object({
  Date: z.string(),
  Type: z.string(),
  CoinAmount: z.number(),
});

export const Coin_Purchase_History_Schema = z.object({
  CoinPurchaseHistoryList: z.array(Coin_Purchase_Item_Schema),
});

export const Income_Plus_Wallet_Transactions_Schema = z.object({
  "Transaction History": Transaction_History_Schema,
  /** Added by newer exports; the app doesn't read it. */
  "Coin Purchase History": Coin_Purchase_History_Schema.optional(),
});

// ============================================================================
// Location Review
// ============================================================================

export const Location_Review_Item_Schema = z.object({
  PlaceName: z.string(),
  Date: z.string(),
  Rating: z.string(),
  Status: z.string(),
  Likes: z.string(),
  ReviewText: z.string(),
});

export const Location_Reviews_Schema = z.object({
  ReviewsList: z.array(Location_Review_Item_Schema),
});

export const Location_Review_Schema = z.object({
  "Location Reviews": Location_Reviews_Schema,
});

// ============================================================================
// Post
// ============================================================================

export const Post_Item_Schema = z.object({
  Date: z.string(),
  Link: z.string(),
  Likes: z.string(),
  WhoCanView: z.string(),
  AllowComments: z.string(),
  AllowStitches: z.string(),
  AllowDuets: z.string(),
  AllowStickers: z.string(),
  AllowSharingToStory: z.string(),
  ContentDisclosure: z.string(),
  AIGeneratedContent: z.string(),
  Sound: z.string(),
  Location: z.string(),
  Title: z.string(),
  AddYoursText: z.string(),
  AlternateText: z.string(),
  CoverImage: z.string(),
  /** Added by newer exports; the app doesn't read it. */
  NumberOfCollections: z.string().optional(),
});

export const Posts_Schema = z.object({
  VideoList: z.array(Post_Item_Schema),
});

export const Recently_Deleted_Post_Item_Schema = z.object({
  Date: z.string(),
  DateDeleted: z.string(),
  Link: z.string(),
  Likes: z.string(),
  ContentDisclosure: z.string(),
  AIGeneratedContent: z.string(),
  Sound: z.string(),
  Location: z.string(),
  Title: z.string(),
  AddYoursText: z.string(),
  AlternateText: z.string(),
  CoverImage: z.string(),
});

export const Recently_Deleted_Posts_Schema = z.object({
  PostList: z.array(Recently_Deleted_Post_Item_Schema),
});

export const Lemon8_Deleted_Posts_Schema = z.object({
  App: z.number(),
  Lemon8PostsDeletedList: Unseen_Collection_Schema,
});

export const Lemon8_Posts_Schema = z.object({
  App: z.number(),
  Lemon8PostsList: Unseen_Collection_Schema,
});

export const Post_Schema = z.object({
  Posts: Posts_Schema,
  "Recently Deleted Posts": Recently_Deleted_Posts_Schema,
  /** Newer exports add the subsections below; the app doesn't read them. Seen only empty. */
  "Lemon8 Deleted PostsList": Lemon8_Deleted_Posts_Schema.optional(),
  "Lemon8 PostsList": Lemon8_Posts_Schema.optional(),
  Story: z.record(z.string(), z.unknown()).optional(),
});

// ============================================================================
// Profile
// ============================================================================

export const AI_Moji_Schema = z.object({
  CreateDate: z.string(),
  AIMojiList: z.array(z.string()),
});

export const Autofill_Schema = z.object({
  PhoneNumber: z.string(),
  Email: z.string(),
  FirstName: z.string(),
  LastName: z.string(),
  Address: z.string(),
  ZipCode: z.string(),
  Unit: z.string(),
  City: z.string(),
  State: z.string(),
  Country: z.string(),
});

export const Close_Friend_Schema = z.object({
  createDate: z.string(),
  username: z.string(),
});

export const Close_Friends_List_Schema = z.object({
  CloseFriendsList: z.array(Close_Friend_Schema),
});

export const Platform_Info_Schema = z.object({
  Description: z.string(),
  Name: z.string(),
  Platform: z.string(),
  "Profile Photo": z.string(),
});

export const Profile_Map_Schema = z.object({
  PlatformInfo: z.array(Platform_Info_Schema),
  aiSelf: z.string(),
  bioDescription: z.string(),
  birthDate: z.string(),
  displayName: z.string(),
  emailAddress: z.string(),
  followerCount: z.number(),
  followingCount: z.number(),
  inferredGender: z.string(),
  instagramLink: z.string(),
  lemon8Link: z.string(),
  likesReceived: z.string(),
  profilePhoto: z.string(),
  profileVideo: z.string(),
  telephoneNumber: z.string(),
  userName: z.string(),
  youtubeLink: z.string(),
  /** Newer exports add the fields below; the app doesn't read them. */
  accountRegion: z.string().optional(),
  fundraiser: z.string().optional(),
});

export const Profile_Info_Schema = z.object({
  App: z.number(),
  ProfileMap: Profile_Map_Schema,
});

export const Profile_View_Item_Schema = z.object({
  Date: z.string(),
  Username: z.string(),
});

export const Profile_Views_Schema = z.object({
  ProfileViewList: z.array(Profile_View_Item_Schema),
});

export const Muted_User_Schema = z.object({
  createDate: z.string(),
  username: z.string(),
  mutedContent: z.array(z.string()),
});

export const User_Mute_List_Schema = z.object({
  UserMuteList: z.array(Muted_User_Schema),
});

export const Lemon8_Profile_Info_Schema = z.object({
  App: z.number(),
  ProfileMap: z.object({
    PlatformInfo: z.array(z.unknown()),
    bioDescription: z.string(),
    birthDate: z.string(),
    emailAddress: z.string(),
    likesReceived: z.string(),
    profilePhoto: z.string(),
    telephoneNumber: z.string(),
    userName: z.string(),
  }),
});

export const Lemon8_Settings_Schema = z.object({
  App: z.number(),
  Settings: z.object({
    PrivateAccount: z.string(),
    Friends: z.string(),
    PotentialConnections: z.string(),
    Others: z.string(),
    Interactions: z.string(),
    SuggestedPost: z.string(),
    NewFollowingPost: z.string(),
    DirectMessages: z.string(),
  }),
});

export const Profile_Schema = z.object({
  "AI-Moji": AI_Moji_Schema,
  AISelfImage: z.record(z.string(), z.unknown()),
  Autofill: Autofill_Schema,
  "Profile Info": Profile_Info_Schema,
  /** Newer exports add the subsections below. The app doesn't display them. */
  "Close Friends List": Close_Friends_List_Schema.optional(),
  "Lemon8 Block List": Block_List_Schema.optional(),
  "Lemon8 Profile Info": Lemon8_Profile_Info_Schema.optional(),
  "Lemon8 Settings": Lemon8_Settings_Schema.optional(),
  ProfileViews: Profile_Views_Schema.optional(),
  "User Mute List": User_Mute_List_Schema.optional(),
});

// ============================================================================
// TikTok Shop
// ============================================================================

export const Shop_Message_Schema = z.object({
  send_time: z.string(),
  shop_name: z.string(),
  content: z.string(),
  /**
   * The name is a guess: the report this list is known from (issue #8) had it masked. TikTok's list of data types for its
   * Data Portability API gives these messages as "[ConversationTimestamp] Speaker: Detailed Content".
   */
  speaker: z.string().optional(),
});

export const Communication_With_Shops_Schema = z.object({
  CommunicationHistories: z.record(z.string(), z.array(Shop_Message_Schema)),
});

export const Pay_Card_Schema = z.object({
  CardType: z.string(),
  MaskedCardNumber: z.string(),
  ExpireDate: z.string(),
  CardOwnerName: z.string(),
  /**
   * The name is a guess: the report this list is known from (issue #10) had its first word masked. TikTok's list of data
   * types for its Data Portability API has a "Linked date" here.
   */
  BindDate: z.string().optional(),
});

export const Current_Payment_Information_Schema = z.object({
  PayCard: z.array(Pay_Card_Schema),
});

export const Customer_Support_Request_Schema = z.object({
  request_date: z.string(),
  topic: z.string(),
  request_number: z.string(),
  description: z.string(),
  attachment_download_links: z.string(),
});

export const Customer_Support_History_Schema = z.object({
  CustomerSupportHistories: z.array(Customer_Support_Request_Schema),
});

export const Order_Dispute_History_Schema = z.object({
  OrderDisputeHistories: Unseen_Collection_Schema,
});

export const Order_Schema = z.object({
  order_date: z.string(),
  order_number: z.string(),
  total_price: z.string(),
  customer_note: z.string(),
  order_status: z.string(),
  Products: z.array(z.object({ product_name: z.string(), variation_name: z.string(), quantity: z.number() })),
  Receiver: z.object({ Name: z.string(), Phone: z.string(), Address: z.string() }),
  logistics_provider: z.string(),
  logistics_tracking_number: z.string(),
});

export const Order_History_Schema = z.object({
  /** Keyed by order number. */
  OrderHistories: z.record(z.string(), Order_Schema),
});

export const Product_Browsing_History_Item_Schema = z.object({
  browsing_date: z.string(),
  shop_name: z.string(),
  product_name: z.string(),
});

export const Product_Browsing_History_Schema = z.object({
  ProductBrowsingHistories: z.array(Product_Browsing_History_Item_Schema),
});

export const Product_Review_Schema = z.object({
  post_date: z.string(),
  shop_name: z.string(),
  product_name: z.string(),
  order_id: z.string(),
  review: z.string(),
  variation_name: z.string(),
});

export const Product_Reviews_Schema = z.object({
  ProductReviewHistories: z.array(Product_Review_Schema),
});

export const Return_Or_Refund_Schema = z.object({
  request_time: z.string(),
  order_number: z.string(),
  logistic_provider: z.string(),
  reason: z.string(),
  request_status: z.string(),
  request_number: z.string(),
  request_type: z.string(),
  return_tracking_number: z.string(),
  refund_amount: z.string(),
  refund_method: z.string(),
  customer_note: z.string(),
});

export const Returns_And_Refunds_History_Schema = z.object({
  ReturnAndRefundHistories: z.array(Return_Or_Refund_Schema),
});

export const Saved_Address_Item_Schema = z.object({
  receiver_name: z.string(),
  masked_phone_number: z.string(),
  /** Spelled like this in the export. */
  adress_info: z.string(),
});

export const Saved_Address_Information_Schema = z.object({
  SavedAddress: z.array(Saved_Address_Item_Schema),
});

export const Shopping_Cart_Item_Schema = z.object({
  CreateTime: z.string(),
  SkuCount: z.number(),
  ShopName: z.string(),
  ProductName: z.string(),
});

export const Shopping_Cart_List_Schema = z.object({
  ShoppingCart: z.array(Shopping_Cart_Item_Schema),
});

export const Voucher_Item_Schema = z.object({
  ReceivedDate: z.string(),
  VoucherId: z.string(),
  CostType: z.number(),
  VoucherName: z.string(),
  VoucherText: z.string(),
  Status: z.string(),
});

export const Vouchers_Schema = z.object({
  Vouchers: z.array(Voucher_Item_Schema),
});

export const Favorite_Product_Schema = z.object({
  Product: z.string(),
  Shop: z.string(),
  Time: z.string(),
});

export const TikTok_Favorite_Item_Schema = z.object({
  TikTokFavoriteItemResult: z.object({ TikTokFavoriteItemList: z.array(Favorite_Product_Schema) }),
});

export const TikTok_Shop_Schema = z.object({
  "Communication With Shops": Communication_With_Shops_Schema,
  "Current Payment Information": Current_Payment_Information_Schema,
  "Customer Support History": Customer_Support_History_Schema,
  "Order Dispute History": Order_Dispute_History_Schema,
  "Order History": Order_History_Schema,
  "Product Browsing History": Product_Browsing_History_Schema,
  "Product Reviews": Product_Reviews_Schema,
  "Returns and Refunds History": Returns_And_Refunds_History_Schema,
  "Saved Address Information": Saved_Address_Information_Schema,
  "Shopping Cart List": Shopping_Cart_List_Schema,
  Vouchers: Vouchers_Schema,
  /** Added by newer exports; the app doesn't read it. */
  TikTokFavoriteItem: TikTok_Favorite_Item_Schema.optional(),
});

// ============================================================================
// Tiktok Live
// ============================================================================

export const Go_Live_Item_Schema = z.object({
  LiveStartTime: z.string(),
  LiveEndTime: z.string(),
  LiveDuration: z.string(),
  RoomId: z.string(),
  RoomTitle: z.string(),
  /** "Uri" is a guess: the report this list is known from (issue #6) had "Cover?", with that word masked. */
  CoverUri: z.string().optional(),
  ReplayUrl: z.string(),
  QualitySetting: z.string(),
  TotalEarning: z.string(),
  TotalGifter: z.string(),
  TotalLike: z.string(),
  TotalView: z.string(),
  MutedList: Unseen_Collection_Schema,
});

export const Go_Live_History_Schema = z.object({
  GoLiveList: z.array(Go_Live_Item_Schema),
});

export const Live_Moderator_Schema = z.object({
  Name: z.string(),
});

export const Go_Live_Settings_Map_Schema = z.object({
  "Allow agencies to find and invite you": z.string(),
  "Allow others to invite you to co-host in LIVE": z.string(),
  "Allow people to send and receive comments during your LIVE": z.string(),
  "Allow suggested LIVE hosts to invite you to co-host in LIVE": z.string(),
  "Allow viewers to request to go LIVE with you": z.string(),
  "Allow viewers to see and send questions and answers in your LIVE": z.string(),
  "Allow viewers to send you gifts during your LIVE": z.string(),
  "Hide comments that contain the following keywords from your LIVE": z.array(z.string()),
  "Hide potential spam or offensive comments from your LIVE": z.string(),
  "People you assigned to moderate your LIVE": z.array(Live_Moderator_Schema),
  "Show your username and gift information in features with ranking lists": z.string(),
});

export const Go_Live_Settings_Schema = z.object({
  SettingsMap: Go_Live_Settings_Map_Schema,
});

export const Watch_Live_Comment_Item_Schema = z.object({
  CommentTime: z.string(),
  CommentContent: z.string(),
  RawTime: z.number(),
});

export const Watch_Live_Question_Item_Schema = z.object({
  QuestionTime: z.string(),
  QuestionContent: z.string(),
  RawTime: z.number(),
});

export const Watch_Live_History_Item_Schema = z.object({
  Comments: z.array(Watch_Live_Comment_Item_Schema),
  Questions: z.array(Watch_Live_Question_Item_Schema),
  WatchTime: z.string(),
  Link: z.string(),
});

export const Watch_Live_History_Map_Schema = z.record(z.string(), Watch_Live_History_Item_Schema);

export const Watch_Live_History_Schema = z.object({
  WatchLiveMap: Watch_Live_History_Map_Schema,
});

export const Watch_Live_Settings_Map_Schema = z.object({
  app: z.string(),
  web: z.string(),
});

export const Watch_Live_Settings_Schema = z.object({
  WatchLiveSettingsMap: Watch_Live_Settings_Map_Schema,
  MostRecentModificationTimeInApp: z.string(),
  MostRecentModificationTimeInWeb: z.string(),
});

export const Tiktok_Live_Schema = z.object({
  "Go Live History": Go_Live_History_Schema,
  "Go Live Settings": Go_Live_Settings_Schema,
  /** Left out of newer exports, which keep LIVE comments in Watch Live History. */
  "Watch Live Comment": z.record(z.string(), z.unknown()).optional(),
  "Watch Live History": Watch_Live_History_Schema,
  "Watch Live Settings": Watch_Live_Settings_Schema,
});

// ============================================================================
// Your Activity
// ============================================================================

export const Activity_Summary_Map_Schema = z.object({
  note: z.string(),
  videosCommentedOnSinceAccountRegistration: z.number(),
  videosSharedSinceAccountRegistration: z.number(),
  videosWatchedToTheEndSinceAccountRegistration: z.number(),
});

export const Activity_Summary_Schema = z.object({
  ActivitySummaryMap: Activity_Summary_Map_Schema,
});

export const Donation_Schema = z.object({
  DonationList: Unseen_Collection_Schema,
});

export const Favorite_Collection_Item_Schema = z.object({
  Date: z.string(),
  FavoriteCollection: z.string(),
});

export const Favorite_Collection_Schema = z.object({
  FavoriteCollectionList: z.array(Favorite_Collection_Item_Schema),
});

export const Favorite_Effects_Item_Schema = z.object({
  Date: z.string(),
  EffectLink: z.string(),
});

export const Favorite_Effects_Schema = z.object({
  FavoriteEffectsList: z.array(Favorite_Effects_Item_Schema),
});

export const Favorite_Comment_Schema = z.object({
  FavoriteCommentList: z.array(z.object({ FavoriteComment: z.string() })),
});

export const Favorite_Drama_Schema = z.object({
  FavoriteDramaList: z.array(z.object({ DramaTitle: z.string() })),
});

export const Favorite_Hashtags_Item_Schema = z.object({
  Date: z.string(),
  Link: z.string(),
});

export const Favorite_Hashtags_Schema = z.object({
  FavoriteHashtagList: z.array(Favorite_Hashtags_Item_Schema),
});

export const Favorite_Location_Schema = z.object({
  FavoriteLocationList: z.array(z.object({ FavoriteLocation: z.string() })),
});

export const Favorite_Sounds_Item_Schema = z.object({
  Date: z.string(),
  Link: z.string(),
});

export const Favorite_Sounds_Schema = z.object({
  FavoriteSoundList: z.array(Favorite_Sounds_Item_Schema),
});

export const Favorite_Videos_Item_Schema = z.object({
  Date: z.string(),
  Link: z.string(),
});

export const Favorite_Videos_Schema = z.object({
  App: z.number(),
  FavoriteVideoList: z.array(Favorite_Videos_Item_Schema),
});

export const Follower_Item_Schema = z.object({
  Date: z.string(),
  UserName: z.string(),
});

export const Follower_Schema = z.object({
  App: z.number(),
  IsFastLane: z.boolean(),
  FansList: z.array(Follower_Item_Schema),
});

export const Following_Item_Schema = z.object({
  Date: z.string(),
  UserName: z.string(),
});

export const Following_Schema = z.object({
  App: z.number(),
  IsFastLane: z.boolean(),
  Following: z.array(Following_Item_Schema),
});

export const Fundraiser_Schema = z.object({
  FundraiserList: Unseen_Collection_Schema,
});

export const Hashtag_List_Schema = z.object({
  HashtagName: z.string(),
  HashtagLink: z.string(),
});

export const Hashtag_Schema = z.object({
  HashtagList: z.array(Hashtag_List_Schema),
});

export const Like_List_Item_Schema = z.object({
  date: z.string(),
  link: z.string(),
});

export const Like_List_Schema = z.object({
  App: z.number(),
  ItemFavoriteList: z.array(Like_List_Item_Schema),
});

export const Login_History_Item_Schema = z.object({
  Date: z.string(),
  IP: z.string(),
  DeviceModel: z.string(),
  DeviceSystem: z.string(),
  NetworkType: z.string(),
  Carrier: z.string(),
});

export const Login_History_Schema = z.object({
  LoginHistoryList: z.array(Login_History_Item_Schema),
});

export const Location_Data_Schema = z.object({
  Date: z.string(),
  GpsData: z.string(),
  LastRegion: z.string(),
});

export const Most_Recent_Location_Data_Schema = z.object({
  LocationData: Location_Data_Schema,
});

export const Sent_Gift_Schema = z.object({
  Date: z.string(),
  GiftAmount: z.string(),
  UserName: z.string(),
});

export const Send_Gifts_Schema = z.object({
  SendGifts: z.array(Sent_Gift_Schema),
});

export const Bought_Gift_Schema = z.object({
  Date: z.string(),
  Price: z.string(),
});

export const Buy_Gifts_Schema = z.object({
  BuyGifts: z.array(Bought_Gift_Schema),
});

export const Purchases_Schema = z.object({
  SendGifts: Send_Gifts_Schema,
  BuyGifts: Buy_Gifts_Schema,
});

export const Search_Item_Schema = z.object({
  Date: z.string(),
  SearchTerm: z.string(),
});

export const Searches_Schema = z.object({
  SearchList: z.array(Search_Item_Schema),
});

export const Share_History_Item_Schema = z.object({
  Date: z.string(),
  SharedContent: z.string(),
  Link: z.string(),
  Method: z.string(),
});

export const Share_History_Schema = z.object({
  ShareHistoryList: z.array(Share_History_Item_Schema),
});

export const Status_Item_Schema = z.object({
  Resolution: z.string(),
  "App Version": z.string(),
  IDFA: z.string(),
  GAID: z.string(),
  "Android ID": z.string(),
  IDFV: z.string(),
  UID: z.number(),
  DID: z.string(),
  "Web ID": z.string(),
});

export const Status_Schema = z.object({
  "Status List": z.array(Status_Item_Schema),
});

export const Watch_History_Item_Schema = z.object({
  Date: z.string(),
  Link: z.string(),
});

export const Watch_History_Schema = z.object({
  VideoList: z.array(Watch_History_Item_Schema),
});

export const Ads_Visit_Item_Schema = z.object({
  CreateTime: z.string(),
  AdTitle: z.string(),
  AdLink: z.string(),
});

export const Ads_Visit_History_Schema = z.object({
  AdsVisitHistoryList: z.array(Ads_Visit_Item_Schema),
});

export const Mini_Drama_Schema = z.object({
  CollectionName: z.string(),
  WatchHistory: z.array(z.object({ LastWatchedTime: z.string(), MiniDramaLink: z.string() })),
});

export const Mini_Drama_Watch_History_Schema = z.object({
  MiniDramaWatchHistoryData: z.array(Mini_Drama_Schema),
});

export const Repost_Item_Schema = z.object({
  Date: z.string(),
  Link: z.string(),
});

export const Reposts_Schema = z.object({
  RepostList: z.array(Repost_Item_Schema),
});

export const Sticker_Item_Schema = z.object({
  Link: z.string(),
  CreationTime: z.string(),
});

export const Stickers_Schema = z.object({
  StickerList: z.array(Sticker_Item_Schema),
});

export const Favorite_Movies_And_TV_Schema = z.object({
  FavoriteMoviesAndTVList: z.array(z.unknown()),
});

export const Favorite_Playlists_Schema = z.object({
  FavoritePlaylistList: z.array(z.unknown()),
});

export const Lemon8_Followed_Hashtags_Schema = z.object({
  FollowedHashtagList: z.array(z.unknown()),
});

export const Lemon8_Follower_Schema = z.object({
  App: z.number(),
  Lemon8FollowersList: z.array(Follower_Item_Schema),
});

export const Lemon8_Following_Schema = z.object({
  App: z.number(),
  Lemon8Following: z.array(Following_Item_Schema),
});

export const Lemon8_Post_Link_Schema = z.object({
  Date: z.string(),
  Link: z.string(),
});

export const Lemon8_Like_List_Schema = z.object({
  App: z.number(),
  Lemon8LikeListList: z.array(Lemon8_Post_Link_Schema),
});

export const Lemon8_Saved_Places_Schema = z.object({
  App: z.number(),
  Lemon8SavedPlacesList: Unseen_Collection_Schema,
});

export const Lemon8_Saved_Posts_Schema = z.object({
  App: z.number(),
  Lemon8SavedPostsList: z.array(Lemon8_Post_Link_Schema),
});

export const Your_Activity_Schema = z.object({
  /** Left out of some newer exports. */
  "Activity Summary": Activity_Summary_Schema.optional(),
  Collection: z.record(z.string(), z.unknown()),
  Donation: Donation_Schema,
  "Favorite Collection": Favorite_Collection_Schema,
  "Favorite Effects": Favorite_Effects_Schema,
  "Favorite Comment": Favorite_Comment_Schema,
  "Favorite Hashtags": Favorite_Hashtags_Schema,
  "Favorite Location": Favorite_Location_Schema,
  "Favorite Sounds": Favorite_Sounds_Schema,
  "Favorite Videos": Favorite_Videos_Schema,
  Follower: Follower_Schema,
  Following: Following_Schema,
  Fundraiser: Fundraiser_Schema,
  Hashtag: Hashtag_Schema,
  "Like List": Like_List_Schema,
  "Login History": Login_History_Schema,
  /** Left out of some newer exports. The app doesn't read it. */
  "Most Recent Location Data": Most_Recent_Location_Data_Schema.optional(),
  Purchases: Purchases_Schema,
  Searches: Searches_Schema,
  "Share History": Share_History_Schema,
  Status: Status_Schema,
  "Watch History": Watch_History_Schema,
  /** Newer exports add the subsections below. The app reads only Reposts. */
  "Ads Visit History": Ads_Visit_History_Schema.optional(),
  "Favorite Drama": Favorite_Drama_Schema.optional(),
  "Favorite Movies and TV": Favorite_Movies_And_TV_Schema.optional(),
  "Favorite Playlists": Favorite_Playlists_Schema.optional(),
  "Lemon8 Followed Hashtags": Lemon8_Followed_Hashtags_Schema.optional(),
  "Lemon8 Follower": Lemon8_Follower_Schema.optional(),
  "Lemon8 Following": Lemon8_Following_Schema.optional(),
  "Lemon8 Like List": Lemon8_Like_List_Schema.optional(),
  "Lemon8 Saved Places": Lemon8_Saved_Places_Schema.optional(),
  "Lemon8 Saved Posts": Lemon8_Saved_Posts_Schema.optional(),
  "Mini Drama Watch History": Mini_Drama_Watch_History_Schema.optional(),
  Reposts: Reposts_Schema.optional(),
  Stickers: Stickers_Schema.optional(),
});

// ============================================================================
// Main TikTok Data Schema
// ============================================================================

/**
 * The export in TikTok's older layout. Newer exports keep some of these subsections under other top-level keys;
 * `newer_layout_locations` in src/stores/constants.ts maps where.
 */
export const TikTok_Data_Schema = z.object({
  "Ads and data": Ads_And_Data_Schema,
  "App Settings": App_Settings_Schema,
  Comment: Comment_Schema,
  "Direct Message": Direct_Message_Schema,
  "Income Plus Wallet Transactions": Income_Plus_Wallet_Transactions_Schema,
  "Location Review": Location_Review_Schema,
  Post: Post_Schema,
  Profile: Profile_Schema,
  "TikTok Shop": TikTok_Shop_Schema,
  "Tiktok Live": Tiktok_Live_Schema,
  "Your Activity": Your_Activity_Schema,
});

export type TikTok_Data = z.infer<typeof TikTok_Data_Schema>;
