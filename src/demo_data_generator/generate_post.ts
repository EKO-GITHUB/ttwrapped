import { faker } from "@faker-js/faker/locale/en";
import { TikTok_Data } from "@/types/TikTok_Data_Schema";
import { format_timestamp } from "./format_timestamp";

export function generate_post() {
  const post: TikTok_Data["Post"] = {
    Posts: {
      VideoList: Array.from({ length: 5 }, () => ({
        Date: format_timestamp(faker.date.past()),
        Link: "",
        Likes: String(faker.number.int({ min: 5, max: 2500 })),
        WhoCanView: "Everyone",
        AllowComments: "Yes",
        AllowStitches: "Yes",
        AllowDuets: "No",
        AllowStickers: "Yes",
        AllowSharingToStory: "Yes",
        ContentDisclosure: "",
        AIGeneratedContent: "",
        Sound: faker.lorem.text(),
        Location: "",
        Title: "N/A",
        AddYoursText: "N/A",
        AlternateText: "N/A",
        CoverImage: "",
      })),
    },
    "Recently Deleted Posts": {
      PostList: [],
    },
  };

  return post;
}
