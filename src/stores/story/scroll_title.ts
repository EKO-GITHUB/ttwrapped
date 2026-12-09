import { t } from "@/i18n/texts";
import { CHARACTERS, Character_Id, get_score } from "@/stores/story/characters";
import { Habit_Scale } from "@/stores/story/compare_habits";
import { Scroll_Title_Copy, Story_Stats } from "@/stores/story/story_types";

/** The animals that stand for a habit. */
export type Habit_Id = {
  [Id in Character_Id]: (typeof CHARACTERS)[Id] extends { habit: Habit_Scale } ? Id : never;
}[Character_Id];

export type Habit = {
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
/** From here on, a habit may be called "many comments" or "few hearts". */
const STRONG_RATING = 3;
const MAX_HABITS = 6;

/**
 * One for every two habits that can go together, in the order of CHARACTERS. Which of the two is stronger doesn't matter. The
 * titles themselves are the messages `story.scroll_title_...`.
 */
export const TITLE_IDS = [
  "koala_cheetah",
  "koala_elephant",
  "koala_parrot",
  "koala_rabbit",
  "koala_pigeon",
  "koala_octopus",
  "koala_squirrel",
  "koala_penguin",
  "koala_dinosaur",
  "koala_raccoon",
  "koala_bee",

  "cat_cheetah",
  "cat_elephant",
  "cat_parrot",
  "cat_rabbit",
  "cat_pigeon",
  "cat_octopus",
  "cat_squirrel",
  "cat_penguin",
  "cat_dinosaur",
  "cat_raccoon",
  "cat_bee",

  "cheetah_parrot",
  "cheetah_rabbit",
  "cheetah_pigeon",
  "cheetah_octopus",
  "cheetah_squirrel",
  "cheetah_penguin",
  "cheetah_dinosaur",
  "cheetah_raccoon",
  "cheetah_bee",

  "elephant_parrot",
  "elephant_rabbit",
  "elephant_pigeon",
  "elephant_octopus",
  "elephant_squirrel",
  "elephant_penguin",
  "elephant_dinosaur",
  "elephant_raccoon",
  "elephant_bee",

  "parrot_pigeon",
  "parrot_octopus",
  "parrot_squirrel",
  "parrot_penguin",
  "parrot_dinosaur",
  "parrot_raccoon",
  "parrot_bee",

  "rabbit_pigeon",
  "rabbit_octopus",
  "rabbit_squirrel",
  "rabbit_penguin",
  "rabbit_dinosaur",
  "rabbit_raccoon",
  "rabbit_bee",

  "pigeon_squirrel",
  "pigeon_penguin",
  "pigeon_dinosaur",
  "pigeon_raccoon",
  "pigeon_bee",

  "octopus_squirrel",
  "octopus_penguin",
  "octopus_dinosaur",
  "octopus_raccoon",
  "octopus_bee",

  "squirrel_penguin",
  "squirrel_dinosaur",
  "squirrel_raccoon",
  "squirrel_bee",

  "penguin_raccoon",
  "penguin_bee",

  "dinosaur_raccoon",
  "dinosaur_bee",

  "raccoon_bee",
] as const;

export type Title_Id = (typeof TITLE_IDS)[number];

/**
 * One habit for each thing the file says enough about, strongest first. A first one that stands out is also the story's
 * animal, because both come from the same scores. Nothing here is about how much or when somebody is on TikTok.
 */
export function get_habits(stats: Story_Stats): Habit[] {
  if (!stats.watch) return [];
  const taken = new Set<string>();
  return HABIT_IDS.map((id) => ({ id, axis: CHARACTERS[id].axis, score: get_score(id, stats) }))
    .filter(({ axis, score }) => score >= 0 || (SCALES.includes(axis) && score > -Infinity))
    .sort((a, b) => b.score - a.score)
    .filter(({ axis }) => !taken.has(axis) && taken.add(axis))
    .slice(0, MAX_HABITS)
    .map(({ id, score }) => ({ id, rating: to_rating(score) }));
}

/** What a habit is called beside its bars. */
export function get_habit_phrase({ id }: Habit) {
  return t(`story.${id}_phrase`);
}

/** The title for the two strongest habits, or null when the file shows only one. Works before the texts are loaded. */
export function find_scroll_title(stats: Story_Stats): { id: Title_Id; habits: [Habit, Habit] } | null {
  const [first, second] = get_habits(stats);
  if (!first || !second) return null;
  const name = HABIT_IDS.filter((id) => id === first.id || id === second.id).join("_");
  const id = TITLE_IDS.find((one) => one === name);
  return id ? { id, habits: [first, second] } : null;
}

export function get_scroll_title(stats: Story_Stats): Scroll_Title_Copy | null {
  const found = find_scroll_title(stats);
  if (!found) return null;
  const habits = found.habits.filter(({ rating }) => rating >= STRONG_RATING).map(({ id }) => t(`story.${id}_word`));
  const [first = "", second = ""] = habits;
  const strong = second ? "two" : first ? "one" : "none";
  return { title: get_title_text(found.id), habits, reason: t("story.title_text", { strong, first, second }) };
}

export function get_title_text(id: Title_Id) {
  return t(`story.scroll_title_${id}`);
}

/** 3 where a habit starts to stand out, 5 where it is full. */
function to_rating(score: number) {
  return Math.max(1, Math.min(MAX_RATING, STRONG_RATING + Math.floor(score * 2 + 1e-9)));
}
