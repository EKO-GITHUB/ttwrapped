import { CHARACTERS, Character_Id, Habit_Words, get_score } from "@/stores/story/characters";
import { Scroll_Title_Copy, Story_Stats } from "@/stores/story/story_types";

/** The animals that stand for a habit. */
type Habit_Id = {
  [Id in Character_Id]: (typeof CHARACTERS)[Id] extends { habit: Habit_Words } ? Id : never;
}[Character_Id];

export type Habit = Habit_Words & {
  id: Habit_Id;
  /** 1 to 5. */
  rating: number;
};

export const HABIT_IDS = (Object.keys(CHARACTERS) as Character_Id[]).filter(
  (id): id is Habit_Id => "habit" in CHARACTERS[id],
);
/** Everybody is somewhere between the two ends of these. The others only count when they stand out. */
const SCALES: readonly string[] = ["likes", "pace", "comments", "age"];
export const MAX_RATING = 5;
const MAX_HABITS = 6;

/** One for every two habits that can go together, in the order of CHARACTERS. Which of the two is stronger doesn't matter. */
export const SCROLL_TITLES = {
  koala_cheetah: "Confetti Cannon",
  koala_elephant: "Front-Row Fan",
  koala_parrot: "Fan Club President",
  koala_rabbit: "Secret Admirer",
  koala_pigeon: "Matchmaker",
  koala_octopus: "Crowd Favorite",
  koala_squirrel: "Scrapbooker",
  koala_penguin: "First Fan",
  koala_dinosaur: "Nostalgic Heart",
  koala_raccoon: "Talent Scout",
  koala_bee: "Good Neighbor",

  cat_cheetah: "Lightning Judge",
  cat_elephant: "Film Critic",
  cat_parrot: "Straight Talker",
  cat_rabbit: "Poker Face",
  cat_pigeon: "Personal Shopper",
  cat_octopus: "Casting Director",
  cat_squirrel: "Museum Curator",
  cat_penguin: "Taste Tester",
  cat_dinosaur: "Antiques Expert",
  cat_raccoon: "Truffle Hunter",
  cat_bee: "Head Chef",

  cheetah_parrot: "Auctioneer",
  cheetah_rabbit: "Ninja",
  cheetah_pigeon: "Express Courier",
  cheetah_octopus: "Goalkeeper",
  cheetah_squirrel: "Bargain Hunter",
  cheetah_penguin: "Trend Surfer",
  cheetah_dinosaur: "Time Traveler",
  cheetah_raccoon: "Quiz Champion",
  cheetah_bee: "One-Take Wonder",

  elephant_parrot: "Talk Show Host",
  elephant_rabbit: "Good Listener",
  elephant_pigeon: "Tour Guide",
  elephant_octopus: "Perfect Host",
  elephant_squirrel: "Librarian",
  elephant_penguin: "Premiere Guest",
  elephant_dinosaur: "Historian",
  elephant_raccoon: "Deep Diver",
  elephant_bee: "Storyteller",

  parrot_pigeon: "Megaphone",
  parrot_octopus: "Life of the Party",
  parrot_squirrel: "Quote Collector",
  parrot_penguin: "News Anchor",
  parrot_dinosaur: "History Podcast",
  parrot_raccoon: "Star Reporter",
  parrot_bee: "Open Mic",

  rabbit_pigeon: "Secret Agent",
  rabbit_octopus: "Keeper of Secrets",
  rabbit_squirrel: "Treasure Chest",
  rabbit_penguin: "Sneak Preview",
  rabbit_dinosaur: "Time Capsule",
  rabbit_raccoon: "Private Eye",
  rabbit_bee: "Silent Film Star",

  pigeon_squirrel: "Gift Shop",
  pigeon_penguin: "Trendsetter",
  pigeon_dinosaur: "Retro DJ",
  pigeon_raccoon: "Search Party",
  pigeon_bee: "TV Station",

  octopus_squirrel: "Lost and Found",
  octopus_penguin: "Insider",
  octopus_dinosaur: "Family Album",
  octopus_raccoon: "Mission Control",
  octopus_bee: "Local Celebrity",

  squirrel_penguin: "Early Adopter",
  squirrel_dinosaur: "Fossil Collector",
  squirrel_raccoon: "Treasure Hunter",
  squirrel_bee: "Mood Board",

  penguin_raccoon: "Explorer",
  penguin_bee: "Daily Special",

  dinosaur_raccoon: "Archaeologist",
  dinosaur_bee: "Remix Artist",

  raccoon_bee: "Inventor",
} as const;

export type Title_Id = keyof typeof SCROLL_TITLES;

/**
 * One habit for each thing the file says enough about, strongest first. A first one that stands out is also the story's
 * animal, because both come from the same scores. Nothing here is about how much or when somebody is on TikTok.
 */
export function get_habits(stats: Story_Stats): Habit[] {
  if (!stats.watch) return [];
  const taken = new Set<string>();
  return HABIT_IDS.map((id) => ({ id, ...CHARACTERS[id], score: get_score(id, stats) }))
    .filter(({ axis, score }) => score >= 0 || (SCALES.includes(axis) && score > -Infinity))
    .sort((a, b) => b.score - a.score)
    .filter(({ axis }) => !taken.has(axis) && taken.add(axis))
    .slice(0, MAX_HABITS)
    .map(({ id, habit, score }) => ({ id, word: habit.word, phrase: habit.phrase, rating: to_rating(score) }));
}

/** The title for the two strongest habits, or null when the file shows only one. */
export function get_scroll_title(stats: Story_Stats): Scroll_Title_Copy | null {
  const [first, second] = get_habits(stats);
  const id = first && second && get_title_id(first.id, second.id);
  return id ? { id, title: SCROLL_TITLES[id], habits: [first.word, second.word] } : null;
}

function get_title_id(...habits: [Habit_Id, Habit_Id]) {
  const id = HABIT_IDS.filter((one) => habits.includes(one)).join("_");
  return is_title_id(id) ? id : null;
}

function is_title_id(id: string): id is Title_Id {
  return Object.hasOwn(SCROLL_TITLES, id);
}

/** 3 where a habit starts to stand out, 5 where it is full. */
function to_rating(score: number) {
  return Math.max(1, Math.min(MAX_RATING, 3 + Math.floor(score * 2 + 1e-9)));
}
