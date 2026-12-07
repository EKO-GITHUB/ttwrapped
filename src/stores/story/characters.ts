import { format_count, pluralize } from "@/lib/format";
import { format_ratio, get_tenths, round_ratio } from "@/stores/story/number_text";
import { format_part_span, format_share, format_start, possessive, subject } from "@/stores/story/story_text";
import { Character_Copy, Story_Stats, Voice } from "@/stores/story/story_types";

type Axis =
  "likes" | "pace" | "clock" | "days" | "comments" | "sending" | "saves" | "age" | "searches" | "posts" | "neutral";

type Character = {
  name: string;
  art: string;
  axis: Axis;
  /** The trait, or null when the file says too little about it. */
  get_value: (stats: Story_Stats) => number | null;
  /** Where a trait starts to stand out, and where it couldn't be much stronger. */
  at: number;
  full: number;
  fact: (stats: Story_Stats, voice: Voice) => string;
  line: Record<Voice, string>;
};

const MIN_VIDEOS = 200;
const MIN_DATED_VIDEOS = 100;
/** As on the slide about video age. */
export const MIN_SHARE_DATED = 0.8;
const MIN_FREE_SPIRIT_DAYS = 30;
const SHORT_VISIT_VIDEOS = 300;
const SHORT_VISIT_DAYS = 14;
const MAX_CHARACTERS = 3;

export const CHARACTERS = {
  like_monster: {
    name: "Like Monster",
    art: "interaction_monster",
    axis: "likes",
    get_value: (stats) => get_per_video(stats, stats.likes?.count, 20),
    at: 0.1,
    full: 0.4,
    fact: (stats, voice) =>
      stats.likes?.ratio
        ? `${subject(voice)} liked ${format_ratio(stats.likes.ratio)} videos.`
        : `${subject(voice)} liked ${format_count(stats.likes?.count ?? 0)} videos.`,
    line: same("Hearts first, questions later."),
  },
  tough_critic: {
    name: "Tough Critic",
    art: "hype_critic_creator",
    axis: "likes",
    get_value: (stats) => invert(get_per_video(stats, stats.likes?.count, 5)),
    at: 33,
    full: 500,
    fact: (stats, voice) => `${subject(voice)} liked ${format_ratio(stats.likes?.ratio ?? 0)} videos.`,
    line: { you: "A heart from you means something.", me: "A heart from me means something." },
  },
  jet_stream: {
    name: "Jet Stream",
    art: "dm_jet_stream",
    axis: "pace",
    get_value: (stats) => {
      const seconds = get_pace(stats);
      return seconds === null ? null : 1 / Math.max(1, seconds);
    },
    at: 1 / 5,
    full: 1 / 2,
    fact: (stats, voice) => {
      const seconds = pluralize(Math.max(1, Math.ceil(stats.watch?.seconds_per_video ?? 0)), "second", "seconds");
      return `${subject(voice)} swiped past half ${possessive(voice)} feed within ${seconds}.`;
    },
    line: { you: "You know by the first frame.", me: "I know by the first frame." },
  },
  feed_scholar: {
    name: "Feed Scholar",
    art: "part_time_powerhouse",
    axis: "pace",
    get_value: get_pace,
    at: 15,
    full: 45,
    fact: (stats, voice) => {
      const seconds = pluralize(Math.max(1, Math.floor(stats.watch?.seconds_per_video ?? 0)), "second", "seconds");
      return `Half ${possessive(voice)} feed got ${seconds} or more.`;
    },
    line: { you: "You hear people out.", me: "I hear people out." },
  },
  midnight_monk: {
    name: "Midnight Monk",
    art: "upload_hermit",
    axis: "clock",
    get_value: (stats) => get_part_share(stats, 3),
    at: 0.3,
    full: 0.6,
    fact: (stats) => describe_part(stats, 3),
    line: { you: "The quiet hours are yours.", me: "The quiet hours are mine." },
  },
  sunrise_scroller: {
    name: "Sunrise Scroller",
    art: "balanced_background_sender",
    axis: "clock",
    get_value: (stats) => get_part_share(stats, 0),
    at: 0.3,
    full: 0.6,
    fact: (stats) => describe_part(stats, 0),
    line: same("First light, first video."),
  },
  free_spirit: {
    name: "Free Spirit",
    art: "comment_comet",
    axis: "days",
    get_value: ({ watch, period }) =>
      watch && period.days >= MIN_FREE_SPIRIT_DAYS ? period.days / watch.days_opened : null,
    at: 1.8,
    full: 6,
    fact: ({ watch, period }, voice) =>
      `${subject(voice)} opened TikTok on ${watch?.days_opened ?? 0} of ${period.days} days.`,
    line: { you: "You come and go as you like.", me: "I come and go as I like." },
  },
  color_commentator: {
    name: "Color Commentator",
    art: "commentator_creator",
    axis: "comments",
    get_value: (stats) => get_per_video(stats, stats.comments?.count, 10),
    at: 0.004,
    full: 0.05,
    fact: (stats, voice) =>
      stats.watch
        ? describe_comment_rate(stats, voice)
        : `${subject(voice)} left ${pluralize(stats.comments?.count ?? 0, "comment", "comments")}.`,
    line: { you: "You talk back to the screen.", me: "I talk back to the screen." },
  },
  quiet_librarian: {
    name: "Quiet Librarian",
    art: "quiet_link_librarian",
    axis: "comments",
    get_value: (stats) => invert(get_per_video(stats, stats.comments?.count, 3)),
    at: 500,
    full: 10_000,
    fact: describe_comment_rate,
    line: { you: "You let the video do the talking.", me: "I let the video do the talking." },
  },
  express_courier: {
    name: "Express Courier",
    art: "drive_by_hype_courier",
    axis: "sending",
    get_value: ({ watch, shares }) =>
      watch && watch.count >= MIN_VIDEOS && shares && shares.count >= 10 && shares.count <= shares.videos
        ? shares.count / shares.videos
        : null,
    at: 0.015,
    full: 0.12,
    fact: ({ shares }, voice) =>
      `${subject(voice)} sent on ${format_ratio((shares?.videos ?? 0) / Math.max(1, shares?.count ?? 0))} videos.`,
    line: {
      you: "Good videos don't stay with you for long.",
      me: "Good videos don't stay with me for long.",
    },
  },
  inbox_legend: {
    name: "Inbox Legend",
    art: "curious_chat_conduit",
    axis: "sending",
    get_value: ({ chats, period }) =>
      chats && chats.videos_received >= 20 ? chats.videos_received / (period.days / 7) : null,
    at: 2,
    full: 40,
    fact: ({ chats }, voice) =>
      `${format_count(chats?.videos_received ?? 0)} videos landed in ${possessive(voice)} inbox.`,
    line: same("It never stays empty for long."),
  },
  window_shopper: {
    name: "Window Shopper",
    art: "all_round_window_shopper",
    axis: "saves",
    get_value: (stats) => get_per_video(stats, stats.saves, 10),
    at: 0.008,
    full: 0.08,
    fact: ({ saves }, voice) => `${subject(voice)} saved ${format_count(saves ?? 0)} videos for later.`,
    line: same("Later is going to be busy."),
  },
  wave_catcher: {
    name: "Wave Catcher",
    art: "creator_crowd_surfer",
    axis: "age",
    get_value: (stats) => get_age_share(stats, 0),
    at: 0.25,
    full: 0.6,
    fact: ({ watch }) =>
      `${format_share(watch?.age.layers[0] ?? 0, watch?.age.dated ?? 1)} videos were less than a day old.`,
    line: { you: "You catch them while they're new.", me: "I catch them while they're new." },
  },
  feed_archaeologist: {
    name: "Feed Archaeologist",
    art: "watcher_with_workshop",
    axis: "age",
    get_value: (stats) => get_age_share(stats, 4),
    at: 0.06,
    full: 0.3,
    fact: ({ watch }) =>
      `${format_share(watch?.age.layers[4] ?? 0, watch?.age.dated ?? 1)} videos were over a year old.`,
    line: { you: "You dig up the classics.", me: "I dig up the classics." },
  },
  search_detective: {
    name: "Search Detective",
    art: "thoughtful_lurker_lite",
    axis: "searches",
    get_value: ({ watch, searches }) =>
      watch && watch.count >= MIN_VIDEOS && searches && searches.count >= 20
        ? searches.count / watch.days_opened
        : null,
    at: 1.5,
    full: 20,
    fact: ({ searches }, voice) => `${subject(voice)} searched ${format_count(searches?.count ?? 0)} times.`,
    line: { you: "You don't wait for the feed to guess.", me: "I don't wait for the feed to guess." },
  },
  broadcast_botanist: {
    name: "Broadcast Botanist",
    art: "broadcast_botanist",
    axis: "posts",
    get_value: ({ posts }) => (posts !== null && posts >= 3 ? posts : null),
    at: 4,
    full: 60,
    fact: (stats, voice) =>
      `${subject(voice)} posted ${format_count(stats.posts ?? 0)} times since ${format_start(stats)}.`,
    line: { you: "You grow your own.", me: "I grow my own." },
  },
  all_rounder: {
    name: "All-Rounder",
    art: "off_app_producer",
    axis: "neutral",
    get_value: () => null,
    at: 1,
    full: 2,
    fact: ({ watch }) =>
      watch
        ? `${pluralize(watch.count, "video", "videos")} on ${pluralize(watch.days_opened, "day", "days")}.`
        : "Some of this, some of that.",
    line: same("A bit of everything."),
  },
  short_visit: {
    name: "Short Visit",
    art: "busy_bee_minimalist",
    axis: "neutral",
    get_value: () => null,
    at: 1,
    full: 2,
    fact: ({ watch }) =>
      `${pluralize(watch?.count ?? 0, "video", "videos")} on ${pluralize(watch?.days_opened ?? 0, "day", "days")}.`,
    line: same("In, out, done."),
  },
} satisfies Record<string, Character>;

export type Character_Id = keyof typeof CHARACTERS;

/** Without a watch history there is nothing to measure a count against, so it is compared with a typical one. */
const WITHOUT_WATCH_HISTORY: {
  id: Character_Id;
  get_count: (stats: Story_Stats) => number | null | undefined;
  typical: number;
  minimum: number;
}[] = [
  { id: "like_monster", get_count: (stats) => stats.likes?.count, typical: 300, minimum: 50 },
  { id: "window_shopper", get_count: (stats) => stats.saves, typical: 100, minimum: 20 },
  { id: "color_commentator", get_count: (stats) => stats.comments?.count, typical: 50, minimum: 20 },
  { id: "inbox_legend", get_count: (stats) => stats.chats?.videos_received, typical: 50, minimum: 20 },
  { id: "search_detective", get_count: (stats) => stats.searches?.count, typical: 100, minimum: 50 },
  { id: "broadcast_botanist", get_count: (stats) => stats.posts, typical: 5, minimum: 3 },
];

/**
 * Up to three characters the file supports, from different traits; the story reveals the first. It never comes from the
 * time of day or the days opened, so nobody's nights end up on a card unless they choose that. Weak traits never fill a
 * place: a neutral character does, once.
 */
export function get_characters(stats: Story_Stats): Character_Id[] {
  const found = stats.watch ? find_traits(stats) : find_counts(stats);
  const neutral = get_neutral(stats);
  const first = found[0];
  if (!first || is_about_when(first)) found.unshift(neutral);
  else if (found.length < MAX_CHARACTERS) found.push(neutral);
  return found.slice(0, MAX_CHARACTERS);
}

/** Whether the fact is only the number of videos, which somebody may have taken off the card. */
export function is_fact_a_total(id: Character_Id) {
  return CHARACTERS[id].axis === "neutral";
}

export function get_art_url(art: string) {
  return `/user_profiles/${art}_512.webp`;
}

export function get_character_copy(id: Character_Id, stats: Story_Stats, voice: Voice): Character_Copy {
  const character: Character = CHARACTERS[id];
  return { name: character.name, fact: character.fact(stats, voice), line: character.line[voice] };
}

function find_traits(stats: Story_Stats): Character_Id[] {
  const traits = (Object.keys(CHARACTERS) as Character_Id[])
    .map((id) => ({ id, score: get_score(CHARACTERS[id], stats) }))
    .filter((trait) => trait.score >= 0)
    .sort((a, b) => b.score - a.score);

  const chosen: typeof traits = [];
  for (const trait of traits) {
    const is_axis_taken = chosen.some((other) => CHARACTERS[other.id].axis === CHARACTERS[trait.id].axis);
    if (!is_about_when(trait.id) && !is_axis_taken && chosen.length < MAX_CHARACTERS) chosen.push(trait);
  }

  const about_when = traits.find((trait) => is_about_when(trait.id));
  const weakest = chosen[MAX_CHARACTERS - 1];
  if (about_when && (!weakest || about_when.score > weakest.score)) {
    chosen.splice(MAX_CHARACTERS - 1);
    chosen.push(about_when);
  }
  return chosen.map((trait) => trait.id);
}

function find_counts(stats: Story_Stats): Character_Id[] {
  return WITHOUT_WATCH_HISTORY.map(({ id, get_count, typical, minimum }) => {
    const count = get_count(stats) ?? 0;
    return { id, score: count >= minimum ? count / typical : 0 };
  })
    .filter((trait) => trait.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CHARACTERS)
    .map((trait) => trait.id);
}

/** 0 where the trait starts to stand out, 1 where it is full; below 0 the file doesn't show it. */
function get_score(character: Character, stats: Story_Stats) {
  const value = character.get_value(stats);
  if (value === null || !(value > 0)) return -Infinity;
  return Math.log(value / character.at) / Math.log(character.full / character.at);
}

function get_neutral({ watch }: Story_Stats): Character_Id {
  const is_short = watch && (watch.count < SHORT_VISIT_VIDEOS || watch.days_opened < SHORT_VISIT_DAYS);
  return is_short ? "short_visit" : "all_rounder";
}

function is_about_when(id: Character_Id) {
  const { axis } = CHARACTERS[id];
  return axis === "clock" || axis === "days";
}

/** More likes than videos means that the two lists don't belong together. */
function get_per_video({ watch }: Story_Stats, count: number | null | undefined, minimum: number) {
  if (!watch || watch.count < MIN_VIDEOS || count == null || count < minimum || count > watch.different) return null;
  return count / watch.different;
}

function invert(value: number | null) {
  return value === null ? null : 1 / value;
}

function get_pace({ watch }: Story_Stats) {
  return watch && watch.count >= MIN_VIDEOS ? watch.seconds_per_video : null;
}

/** Only when the same part also wins on the hours slide, so the two can't disagree. */
function get_part_share({ watch }: Story_Stats, part: 0 | 3) {
  if (!watch || watch.count < MIN_VIDEOS || watch.winner !== part) return null;
  return watch.day_parts[part] / watch.count;
}

function get_age_share({ watch }: Story_Stats, layer: 0 | 4) {
  if (!watch || watch.count < MIN_VIDEOS || watch.age.dated < MIN_DATED_VIDEOS) return null;
  if (watch.age.share_dated < MIN_SHARE_DATED) return null;
  return watch.age.layers[layer]! / watch.age.dated;
}

function describe_part({ watch }: Story_Stats, part: 0 | 3) {
  return `${watch?.part_windows[part] ?? 0} of every 100 videos came up between ${format_part_span(part)}.`;
}

function describe_comment_rate({ watch, comments }: Story_Stats, voice: Voice) {
  const ratio = (watch?.different ?? 0) / Math.max(1, comments?.count ?? 0);
  const tenths = get_tenths(ratio);
  if (tenths !== null) return `${subject(voice)} left ${format_count(comments?.count ?? 0)} comments.`;
  return `${subject(voice)} left a comment for every ${format_count(round_ratio(ratio))} videos.`;
}

function same(line: string): Record<Voice, string> {
  return { you: line, me: line };
}
