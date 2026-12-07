import { faker } from "@faker-js/faker/locale/en";
import type { Demo_Event, Demo_Year } from "@/demo_data_generator/generate_demo_year";
import { random_of_array } from "@/demo_data_generator/random_of_array";
import { TikTok_Data } from "@/types/TikTok_Data_Schema";
import { format_timestamp } from "./format_timestamp";

const HASHTAGS = ["easyrecipes", "balcony", "bikerepair", "lisbon", "desksetup", "catsoftiktok"];

export function generate_your_activity(demo_year: Demo_Year) {
  const your_activity: TikTok_Data["Your Activity"] = {
    "Activity Summary": {
      ActivitySummaryMap: {
        note: "data may have delays of up to several days",
        videosCommentedOnSinceAccountRegistration: faker.number.int({ min: 5, max: 2000 }),
        videosSharedSinceAccountRegistration: faker.number.int({ min: 5, max: 2000 }),
        videosWatchedToTheEndSinceAccountRegistration: faker.number.int({ min: 1000, max: 25000 }),
      },
    },
    Collection: {},
    Donation: {
      DonationList: null,
    },
    "Favorite Collection": {
      FavoriteCollectionList: Array.from({ length: 25 }, () => ({
        Date: format_timestamp(faker.date.past()),
        FavoriteCollection: faker.animal.cat(),
      })),
    },
    "Favorite Comment": {
      FavoriteCommentList: [],
    },
    "Favorite Effects": {
      FavoriteEffectsList: Array.from({ length: 3 }, () => ({
        Date: format_timestamp(faker.date.past()),
        EffectLink: "",
      })),
    },
    "Favorite Hashtags": {
      FavoriteHashtagList: [],
    },
    "Favorite Location": {
      FavoriteLocationList: [],
    },
    "Favorite Sounds": {
      FavoriteSoundList: null,
    },
    "Favorite Videos": {
      App: 1,
      FavoriteVideoList: demo_year.favorites.map(to_list_item),
    },
    Follower: {
      App: 1,
      IsFastLane: false,
      FansList: Array.from({ length: 50 }, () => ({
        Date: format_timestamp(faker.date.past()),
        UserName: faker.internet.username(),
      })),
    },
    Following: {
      App: 1,
      IsFastLane: false,
      Following: Array.from({ length: 100 }, () => ({
        Date: format_timestamp(faker.date.past()),
        UserName: faker.internet.username(),
      })),
    },
    Fundraiser: {
      FundraiserList: null,
    },
    Hashtag: {
      HashtagList: HASHTAGS.map((name) => ({
        HashtagName: name,
        HashtagLink: `https://www.tiktok.com/tag/${name}`,
      })),
    },
    "Like List": {
      App: 1,
      ItemFavoriteList: demo_year.likes.map(({ time, link }) => ({ date: format_timestamp(time), link })),
    },
    "Login History": {
      LoginHistoryList: demo_year.app_opens.map((time) => ({
        Date: format_timestamp(time),
        IP: faker.internet.ipv4(),
        DeviceModel: faker.lorem.word() + " " + faker.lorem.word(),
        DeviceSystem: faker.lorem.word() + " " + faker.number.int({ min: 10, max: 19 }),
        NetworkType: random_of_array(["Wi-Fi", "mobile"]),
        Carrier: faker.internet.domainName(),
      })),
    },
    "Most Recent Location Data": {
      LocationData: {
        Date: "N/A",
        GpsData: "N/A",
        LastRegion: "N/A",
      },
    },
    Purchases: {
      SendGifts: {
        SendGifts: null,
      },
      BuyGifts: {
        BuyGifts: null,
      },
    },
    Searches: {
      SearchList: demo_year.searches.map(({ time, term }) => ({
        Date: format_timestamp(time),
        SearchTerm: term,
      })),
    },
    "Share History": {
      ShareHistoryList: demo_year.shares.map(({ time, link }) => ({
        Date: format_timestamp(time),
        SharedContent: "video",
        Link: link,
        Method: random_of_array(["chat_head", "chat_head", "chat_list", "sms", "more"]),
      })),
    },
    Status: {
      "Status List": Array.from({ length: 100 }, () => ({
        Resolution: `${faker.number.int({ min: 1080, max: 4096 })}x${faker.number.int({ min: 1080, max: 4096 })}`,
        "App Version": `${faker.number.int({ min: 5, max: 50 })}.${faker.number.int({ min: 0, max: 99 })}.${faker.number.int({ min: 0, max: 99 })}`,
        IDFA: "",
        GAID: faker.string.uuid(),
        "Android ID": faker.string.ulid(),
        IDFV: "",
        UID: faker.number.int({ min: 500000000, max: 1200000000 }),
        DID: String(faker.number.int({ min: 500000000, max: 1200000000 })),
        "Web ID": "",
      })),
    },
    "Watch History": {
      VideoList: demo_year.views.map(to_list_item),
    },
  };

  return your_activity;
}

function to_list_item({ time, link }: Demo_Event) {
  return { Date: format_timestamp(time), Link: link };
}
