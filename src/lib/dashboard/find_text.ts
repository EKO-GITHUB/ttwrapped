import { to_date } from "@/lib/format";
import type { Comment, Your_Activity } from "@/types/App_Data_Schema";
import type { Conversation } from "./conversations";

export type Found_Kind = "search" | "comment" | "message";

export type Findable_Text = {
  kind: Found_Kind;
  /** Null when the export has no readable date for it. */
  time: number | null;
  text: string;
  lower_text: string;
  /** Where a message is: its chat and its place in it. */
  message?: { conversation: Conversation; index: number };
};

export type Found_Texts = { conversations: Conversation[]; texts: Findable_Text[]; counts: Record<Found_Kind, number> };

/** Everything the dashboard can find by its words, newest first. */
export function list_findable_texts({
  searches,
  comments,
  conversations,
}: {
  searches: Your_Activity["Searches"]["SearchList"];
  comments: Comment["Comments"]["CommentsList"];
  conversations: Conversation[];
}): Findable_Text[] {
  const texts: Findable_Text[] = [];
  for (const item of searches) texts.push(to_findable("search", to_time(item.Date), item.SearchTerm));
  for (const item of comments) texts.push(to_findable("comment", to_time(item.date), item.comment));
  for (const conversation of conversations) {
    for (const [index, message] of conversation.messages.entries()) {
      texts.push({ ...to_findable("message", message.time, message.content), message: { conversation, index } });
    }
  }
  return texts.filter((item) => item.lower_text !== "").sort((a, b) => (b.time ?? 0) - (a.time ?? 0));
}

export function find_texts(texts: Findable_Text[], conversations: Conversation[], query: string): Found_Texts {
  const found: Found_Texts = { conversations: [], texts: [], counts: { search: 0, comment: 0, message: 0 } };
  const needle = to_search_text(query);
  if (!needle) return found;

  found.conversations = conversations.filter((conversation) =>
    to_search_text(conversation.name).includes(needle.replace(/^@/, "")),
  );
  for (const item of texts) {
    if (!item.lower_text.includes(needle)) continue;
    found.texts.push(item);
    found.counts[item.kind] += 1;
  }
  return found;
}

/** Splits a text at the matches of a query, so they can be marked: ["", "moss", " garden"]. Odd places are matches. */
export function split_at_matches(text: string, query: string): string[] {
  const needle = to_search_text(query)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replaceAll("'", "['‘’]")
    .replaceAll('"', '["“”]')
    .replaceAll("i", "[iıİ]")
    .replaceAll(" ", "\\s+");
  return needle ? text.normalize().split(new RegExp(`(${needle})`, "iu")) : [text];
}

/**
 * Phones write curly quotes, which nobody types into a search box, and some write "é" as two characters. Turkish has an
 * "i" with a dot and one without, also as capitals, and people type either.
 */
export function to_search_text(text: string) {
  return text
    .normalize()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .replaceAll("İ", "i")
    .toLowerCase()
    .replaceAll("ı", "i");
}

function to_findable(kind: Found_Kind, time: number | null, text: string): Findable_Text {
  return { kind, time, text, lower_text: to_search_text(text) };
}

function to_time(date: string) {
  return to_date(date)?.getTime() ?? null;
}
