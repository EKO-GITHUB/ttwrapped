import "server-only";
import { t } from "@/i18n/texts";
import { format_count, format_decimal, format_percent } from "@/lib/format";
import { describe_step, get_scale_label } from "@/lib/habit_counts/describe_step";
import { ANY, MIN_PEOPLE, SCALES, SCALE_IDS, Scale_Id, get_step_range } from "@/lib/habit_counts/scales";
import { Shift, add_up, count, count_people, find_shifts } from "@/lib/habit_counts/server/check_batches";
import { parse_counts } from "@/lib/habit_counts/server/counts_file";
import { CHARACTERS } from "@/stores/story/characters";
import { FULL, Habit_Scale, STANDS_OUT, get_share_below } from "@/stores/story/compare_habits";
import { HABIT_IDS, Habit_Id } from "@/stores/story/scroll_title";

type Counts = ReturnType<typeof parse_counts>;

const LONGEST_BAR = 30;

/** What people shared and what it says about the limits of the habits, as lines for the console. */
export function describe_counts({ day, people_on_day, batches }: Counts): string[] {
  const people = count_people(batches);
  const counts = add_up(batches);
  const fewest = Math.min(...SCALE_IDS.map((id) => count(counts[id])));

  return [
    `${say_people(people)} shared their habits. Last on ${day} (UTC), ${format_count(people_on_day)} that day.`,
    ...batches.map((batch) => `  From ${batch.from}: ${say_people(batch.people)}`),
    "",
    "Below each scale: how many get 3 or 5 bars with the fixed limits of the app. From 500 people on, also where the",
    "limits would be if people were compared with each other, so that 25% get 3 bars or more and 5% get 5.",
    ...SCALE_IDS.flatMap((id) => ["", ...describe_scale(id, counts[id])]),
    "",
    ...find_shifts(batches).map(describe_shift),
    fewest < MIN_PEOPLE
      ? `Nobody is compared with them yet: the scale with the fewest has ${format_count(fewest)} of ${MIN_PEOPLE} people.`
      : "There are enough to compare people with them: pnpm habits:update",
  ];
}

export function describe_shift({ kind, from, scale, before, now }: Shift) {
  const [share_before, share_now] = [before, now].map(format_percent);
  return kind === "steps"
    ? `${scale}: people from ${from} are unlike those before, ${share_now} on the lowest step instead of ${share_before}.`
    : `${scale}: only ${share_now} of the people from ${from} could be counted, ${share_before} before.`;
}

function describe_scale(id: Scale_Id, steps: readonly number[]) {
  const all = count(steps);
  const title = `${get_scale_label(id)} (${id}): ${say_people(all)}`;
  if (all === 0) return [title];

  const labels = steps.map((_, step) => describe_step(id, step));
  const label_width = Math.max(...labels.map((label) => label.length));
  const count_width = format_count(Math.max(...steps)).length;
  const most = Math.max(...steps);
  return [
    title,
    ...steps.map((people, step) => {
      const bar = "█".repeat(people === 0 ? 0 : Math.max(1, Math.round((people / most) * LONGEST_BAR)));
      const numbers = `${format_count(people).padStart(count_width)}  ${format_percent(people / all).padStart(4)}`;
      return `  ${labels[step]!.padEnd(label_width)}  ${numbers}  ${bar}`.trimEnd();
    }),
    ...HABIT_IDS.flatMap((habit) => (CHARACTERS[habit].habit.scale === id ? describe_habit(habit, steps) : [])),
  ];
}

/**
 * How many people the app's fixed limits call strong, and which limits would be right for these people. Those limits only
 * once the app would use them too.
 */
function describe_habit(habit: Habit_Id, steps: readonly number[]) {
  const { at, full, habit: place } = CHARACTERS[habit];
  const { scale, end } = place;
  const from = end === "more" ? "from" : "up to";
  const describe_bars = (bars: number, limit: number, aim: number) => {
    const value = to_scale(place, limit);
    const below = get_share_below(scale, value, steps);
    const line = `    ${bars} bars ${from} ${say_value(scale, value)}: ${format_percent(end === "more" ? 1 - below : below)} of them`;
    if (count(steps) < MIN_PEOPLE) return line;
    const better = find_value(scale, end === "more" ? 1 - aim : aim, steps);
    return `${line}. ${format_percent(aim)} would be ${from} ${say_value(scale, better)}`;
  };
  return [`  ${t(`story.${habit}_phrase`)}`, describe_bars(3, at, STANDS_OUT), describe_bars(5, full, FULL)];
}

/** Few likes, for example, are measured in videos for each like, and shares of the feed aren't in percent. */
function to_scale({ scale, end }: Habit_Scale, limit: number) {
  if (end === "less") return 1 / limit;
  return SCALES[scale].unit === "percent" ? limit * 100 : limit;
}

/** The value that this part of the people are below: the other way round than `get_share_below`. */
export function find_value(scale: Scale_Id, share_below: number, steps: readonly number[]) {
  let left = share_below * count(steps);
  const step = steps.findIndex((people) => {
    if (left < people) return true;
    left -= people;
    return false;
  });
  const { from, to } = get_step_range(scale, step < 0 ? steps.length - 1 : step);
  const position = step < 0 ? 0 : left / steps[step]!;
  if (to === ANY) return 0;
  if (to === Infinity) return from;
  return from === 0 ? to * position : from * (to / from) ** position;
}

function say_value(scale: Scale_Id, value: number) {
  const { unit } = SCALES[scale];
  if (value === 0) return "none";
  const number = unit === "videos" ? 1 / value : value;
  const text = number < 10 ? format_decimal(number) : format_count(Math.round(number));
  if (unit === "videos") return `1 in ${text} videos`;
  if (unit === "percent") return `${text}%`;
  return unit === "seconds" ? `${text} seconds` : `${text} a ${unit}`;
}

function say_people(people: number) {
  return people === 1 ? "1 person" : `${format_count(people)} people`;
}
