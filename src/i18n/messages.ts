import type account from "@/messages/en/account.json";
import type activity from "@/messages/en/activity.json";
import type cards from "@/messages/en/cards.json";
import type long from "@/messages/en/long.json";
import type page from "@/messages/en/page.json";
import type player from "@/messages/en/player.json";
import type reports from "@/messages/en/reports.json";
import type shared from "@/messages/en/shared.json";
import type story from "@/messages/en/story.json";
import type watching from "@/messages/en/watching.json";

/** The English files decide which texts there are; a test compares the other languages with them. */
export type Messages = {
  /** Everything on the page before a file is opened, and errors. The server sends it with the page. */
  page: typeof page;
  /** Terms, usage, privacy and about. Only server components read it, so it isn't in the browser's code. */
  long: typeof long;
  /** The rest is loaded together with the first view that shows results. */
  shared: typeof shared;
  story: typeof story;
  player: typeof player;
  cards: typeof cards;
  reports: typeof reports;
  watching: typeof watching;
  activity: typeof activity;
  account: typeof account;
};

export type Message_File = keyof Messages;

/** "story.feed_headline" */
export type Text_Key<File extends Message_File = Message_File> = {
  [Name in File]: `${Name}.${keyof Messages[Name] & string}`;
}[File];

export const RESULT_FILES = [
  "shared",
  "story",
  "player",
  "cards",
  "reports",
  "watching",
  "activity",
  "account",
] as const;
export type Result_File = (typeof RESULT_FILES)[number];
