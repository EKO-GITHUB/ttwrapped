"use client";

import { Animated_Number } from "@/components/slideshow/Animated_Number";
import { Slide_Context, Slide_Hero, Slide_Label } from "@/components/slideshow/Slide_Text";
import { format_compact } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import { Comment } from "@/types/TikTok_Data_Schema";

export function Slide_Comments() {
  const comment = useData_store((state) => state.comment);
  const stats = useData_store((state) => state.stats);

  if (!comment || !stats) return null;

  const count = stats.comment_count;
  const top_emoji = get_most_used_emoji(comment);

  return (
    <>
      <Slide_Label>Comments Posted</Slide_Label>
      <Slide_Hero>
        <Animated_Number
          value={count}
          duration={1.8}
          format={format_compact}
        />
      </Slide_Hero>
      <Slide_Context>
        {top_emoji
          ? `Your go-to emoji: ${top_emoji.emoji}`
          : count > 100
            ? "You love to share your thoughts!"
            : "Quality over quantity"}
      </Slide_Context>
    </>
  );
}

function get_most_used_emoji(comment_section: Comment): { emoji: string; count: number } | null {
  const comments = comment_section.Comments?.CommentsList;
  if (!comments || comments.length === 0) return null;

  const emoji_regex = /\p{Emoji_Presentation}|\p{Emoji}\uFE0F/gu;
  const emoji_counts = new Map<string, number>();

  for (const comment of comments) {
    const emojis = comment.comment.match(emoji_regex);
    if (emojis) {
      for (const emoji of emojis) {
        emoji_counts.set(emoji, (emoji_counts.get(emoji) || 0) + 1);
      }
    }
  }

  if (emoji_counts.size === 0) return null;

  let top_emoji = "";
  let max_count = 0;
  for (const [emoji, count] of emoji_counts) {
    if (count > max_count) {
      top_emoji = emoji;
      max_count = count;
    }
  }

  return { emoji: top_emoji, count: max_count };
}
