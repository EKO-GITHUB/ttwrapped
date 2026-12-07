import type { Weighted } from "@/demo_data_generator/create_random";

export const DEMO_USER_NAME = "demo.danny";

/** How much of the year each chat is active, how long it goes on a day, and how much of it the demo person writes. */
export const DEMO_CHATS = [
  { name: "demo.maya", days_share: 0.62, messages_a_day: 5, sent_share: 0.52 },
  { name: "demo.theo", days_share: 0.3, messages_a_day: 4, sent_share: 0.45 },
  { name: "demo.priya", days_share: 0.2, messages_a_day: 3, sent_share: 0.55 },
  { name: "demo.sam", days_share: 0.08, messages_a_day: 3, sent_share: 0.4 },
  { name: "demo.deals", days_share: 0.5, messages_a_day: 1, sent_share: 0 },
];

export const DEMO_SEARCHES: Weighted<string> = [
  ["easy pasta recipe", 9],
  ["how to fix a bike chain", 5],
  ["lisbon travel tips", 5],
  ["small balcony garden", 4],
  ["funny cat videos", 4],
  ["desk setup", 3],
  ["beginner crochet", 3],
  ["one pan dinner", 3],
  ["moving to a new city", 2],
  ["film camera for beginners", 2],
  ["how to fall asleep fast", 2],
  ["10k training plan", 2],
  ["thrift flip", 2],
  ["sourdough starter", 2],
  ["guitar chords easy songs", 1],
  ["how long does rice keep", 1],
  ["birthday cake ideas", 1],
  ["what to see in porto", 1],
];

export const COMMENT_LINES: Weighted<string> = [
  ["why is this so accurate 😭", 8],
  ["the ending 😭😭", 7],
  ["I needed this today", 5],
  ["need the recipe please", 5],
  ["ok I'm trying this tomorrow", 4],
  ["how did you do that??", 4],
  ["the cat knows exactly what it did 😂", 4],
  ["this is my sign", 4],
  ["where is this?", 3],
  ["part 2 please 🙏", 3],
  ["sending this to everyone I know", 3],
  ["I have watched this ten times", 3],
  ["the way I gasped 😭", 3],
  ["underrated", 2],
  ["saving this for later ❤️", 2],
  ["not me doing this right now 😂", 2],
  ["what song is this", 2],
  ["so calming 🌿", 1],
];

/** Made-up names that don't look like anyone's account. */
export const DEMO_CREATORS: Weighted<string> = [
  ["demo.bakes", 9],
  ["demo.cat.diary", 6],
  ["demo.city.walks", 5],
  ["demo.fixes.bikes", 4],
  ["demo.balcony", 3],
  ["demo.sketches", 3],
  ["demo.runs", 2],
  ["demo.vinyl", 2],
];

export const CHAT_LINES: Weighted<string> = [
  ["this is so us", 6],
  ["HAHAHA", 6],
  ["no way", 5],
  ["ok we have to go there", 4],
  ["are you home?", 4],
  ["look at this one", 4],
  ["crying 😭", 4],
  ["call me later?", 3],
  ["you again at 2 am", 3],
  ["making this tonight", 3],
  ["that's literally your dog", 3],
  ["good night", 3],
  ["yes", 3],
  ["wait what", 3],
  ["I sent you this last week", 2],
  ["how was it?", 2],
];
