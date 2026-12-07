import { CHARACTERS, Character_Id, Habit_Words, get_score } from "@/stores/story/characters";
import { Scroll_Name_Copy, Story_Stats } from "@/stores/story/story_types";

export type Habit = Habit_Words & {
  /** 1 to 5. */
  rating: number;
};

type Rated_Id = {
  [Id in Character_Id]: (typeof CHARACTERS)[Id] extends { habit: Habit_Words } ? Id : never;
}[Character_Id];

const RATED_IDS = (Object.keys(CHARACTERS) as Character_Id[]).filter((id): id is Rated_Id => "habit" in CHARACTERS[id]);
/** Everybody is somewhere between the two ends of these. The others only count when they stand out. */
const SCALES: readonly string[] = ["likes", "pace", "comments", "age"];
export const MAX_RATING = 5;
const MAX_HABITS = 6;
const MIN_SYLLABLES = 2;
const MAX_SYLLABLES = 3;

/**
 * One habit for each thing the file says enough about, strongest first. A first one that stands out is also the story's
 * animal, because both come from the same scores. Nothing here is about how much or when somebody is on TikTok.
 */
export function get_habits(stats: Story_Stats): Habit[] {
  if (!stats.watch) return [];
  const taken = new Set<string>();
  return RATED_IDS.map((id) => ({ ...CHARACTERS[id], score: get_score(CHARACTERS[id], stats) }))
    .filter(({ axis, score }) => score >= 0 || (SCALES.includes(axis) && score > -Infinity))
    .sort((a, b) => b.score - a.score)
    .filter(({ axis }) => !taken.has(axis) && taken.add(axis))
    .slice(0, MAX_HABITS)
    .map(({ habit, score }) => ({ ...habit, rating: to_rating(score) }));
}

/** The habits whose syllables make the name, or none when the file shows only one. */
export function get_name_habits(stats: Story_Stats): Habit[] {
  const habits = get_habits(stats).slice(0, MAX_SYLLABLES);
  return habits.length >= MIN_SYLLABLES ? habits : [];
}

/** "WaZiVo", or null when the file says too little. */
export function get_scroll_name(stats: Story_Stats): Scroll_Name_Copy | null {
  const habits = get_name_habits(stats);
  if (habits.length === 0) return null;
  return {
    name: habits.map(({ syllable }) => syllable).join(""),
    words: new Intl.ListFormat("en-US", { type: "unit" }).format(habits.map(({ word }) => word)),
  };
}

/** Whether get_scroll_name could have made it: no habit twice, so also none of the rude words that would give. */
export function is_scroll_name(text: string) {
  const syllables = text.match(/[A-Z][a-z]/g) ?? [];
  const axes = syllables
    .map((one) => RATED_IDS.find((id) => CHARACTERS[id].habit.syllable === one))
    .map((id) => id && CHARACTERS[id].axis);
  return (
    syllables.join("") === text &&
    syllables.length >= MIN_SYLLABLES &&
    syllables.length <= MAX_SYLLABLES &&
    !axes.includes(undefined) &&
    new Set(axes).size === axes.length
  );
}

/** 3 where a habit starts to stand out, 5 where it is full. */
function to_rating(score: number) {
  return Math.max(1, Math.min(MAX_RATING, 3 + Math.floor(score * 2 + 1e-9)));
}
