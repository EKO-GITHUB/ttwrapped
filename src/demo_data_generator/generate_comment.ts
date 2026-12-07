import type { Demo_Year } from "@/demo_data_generator/generate_demo_year";
import { TikTok_Data } from "@/types/TikTok_Data_Schema";
import { format_timestamp } from "./format_timestamp";

export function generate_comment(demo_year: Demo_Year) {
  const comment: TikTok_Data["Comment"] = {
    Comments: {
      App: 1,
      CommentsList: demo_year.comments.map(({ time, text, post_link }) => ({
        date: `${format_timestamp(time)} UTC`,
        comment: text,
        url: "",
        photo: "N/A",
        originalPostUrl: post_link,
      })),
    },
  };

  return comment;
}
