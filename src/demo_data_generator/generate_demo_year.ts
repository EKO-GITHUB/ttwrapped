import { create_random } from "@/demo_data_generator/create_random";
import { CHAT_LINES, COMMENT_LINES, DEMO_CHATS, DEMO_CREATORS, DEMO_SEARCHES } from "@/demo_data_generator/demo_texts";

export type Demo_Event = { time: number; link: string };
export type Demo_Message = { time: number; from: string; content: string };

export type Demo_Year = {
  views: Demo_Event[];
  likes: Demo_Event[];
  favorites: Demo_Event[];
  shares: Demo_Event[];
  comments: { time: number; text: string; post_link: string }[];
  searches: { time: number; term: string }[];
  app_opens: number[];
  chats: { name: string; messages: Demo_Message[] }[];
};

type Random = ReturnType<typeof create_random>;

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;
const DAYS = 365;
/** TikTok's share and login histories go back about half a year. */
const SHORT_LIST_DAYS = 180;

/** Views per day compared with the average, January to December. */
const MONTH_FACTORS = [1.1, 0.85, 0.8, 0.9, 0.75, 1, 1.45, 1.35, 0.85, 1, 1.1, 1.2];

/** When this person opens the app: hour of the day, how often on a weekday and at the weekend, videos per sitting. */
const SITTINGS = [
  { hour: 7.6, spread: 0.4, weekday: 0.6, weekend: 0.1, videos: 18 },
  { hour: 10.5, spread: 0.8, weekday: 0.15, weekend: 0.6, videos: 34 },
  { hour: 12.6, spread: 0.4, weekday: 0.5, weekend: 0.3, videos: 22 },
  { hour: 17.8, spread: 0.7, weekday: 0.5, weekend: 0.4, videos: 26 },
  { hour: 21.8, spread: 0.8, weekday: 0.92, weekend: 0.75, videos: 62 },
  { hour: 24.4, spread: 0.6, weekday: 0.14, weekend: 0.45, videos: 48 },
];

const HOLIDAY = { first_day_ago: 131, last_day_ago: 127 };
/** Likes and comments go back further than the watch history, as in real exports. */
const OLDEST_LIKE = Date.UTC(2021, 2, 3, 19, 12, 40);
const OLDEST_COMMENT = {
  time: Date.UTC(2021, 4, 16, 20, 31, 5),
  text: "first time commenting, be nice",
  post_link: "",
};
/** Videos that come up again are among the last ones saved, so none comes back all year. */
const RECENT_FAVORITES = 120;
const BINGE = { day_ago: 57, hour: 21.9, videos: 430 };

/**
 * A made-up person's year on TikTok: mostly evenings, more in summer, a holiday without the app and one very long
 * night. It is the same year on every load, moved so that it ends yesterday. Hours are the visitor's own, so the demo
 * has the same daily rhythm in every time zone.
 */
export function generate_demo_year(user_name: string, now = new Date()): Demo_Year {
  const random = create_random(20261);
  const year: Demo_Year = {
    views: [],
    likes: [],
    favorites: [],
    shares: [],
    comments: [],
    searches: [],
    app_opens: [],
    chats: [],
  };

  for (let days_ago = DAYS; days_ago >= 1; days_ago -= 1) {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days_ago);
    if (is_day_off(days_ago, random)) continue;

    const is_weekend = midnight.getDay() === 0 || midnight.getDay() === 6;
    const month_factor = MONTH_FACTORS[midnight.getMonth()] ?? 1;

    for (const sitting of SITTINGS) {
      if (random.next() > (is_weekend ? sitting.weekend : sitting.weekday)) continue;
      const start = at_hour(midnight, random.normal(sitting.hour, sitting.spread));
      const videos = Math.max(2, Math.round(random.log_normal(sitting.videos * month_factor, 0.55)));
      add_sitting(year, start, videos, days_ago, random);
    }

    if (days_ago === BINGE.day_ago) add_sitting(year, at_hour(midnight, BINGE.hour), BINGE.videos, days_ago, random);
  }

  year.views.sort((a, b) => a.time - b.time);
  year.likes.unshift({ time: OLDEST_LIKE, link: create_link(OLDEST_LIKE, year, random) });
  year.comments.unshift(OLDEST_COMMENT);
  year.chats = DEMO_CHATS.map((chat) => ({
    name: chat.name,
    messages: create_messages(chat, user_name, year.views, now, random),
  }));
  return year;
}

function is_day_off(days_ago: number, random: Random) {
  const is_holiday = days_ago <= HOLIDAY.first_day_ago && days_ago >= HOLIDAY.last_day_ago;
  return is_holiday || (days_ago !== BINGE.day_ago && random.next() < 0.03);
}

function at_hour(midnight: Date, hour: number) {
  return new Date(midnight).setHours(0, Math.round(hour * 60), 0, 0);
}

function add_sitting(year: Demo_Year, start: number, videos: number, days_ago: number, random: Random) {
  let time = start;
  const keeps_short_lists = days_ago <= SHORT_LIST_DAYS;

  if (keeps_short_lists) year.app_opens.push(start - 4 * SECOND);
  if (random.next() < 0.22) year.searches.push({ time: start + 9 * SECOND, term: random.weighted(DEMO_SEARCHES) });

  for (let index = 0; index < videos; index += 1) {
    const stay = get_stay_seconds(random);
    const view = { time, link: create_link(time, year, random) };
    year.views.push(view);

    if (stay >= 8) {
      const reacted_at = time + Math.round(stay * (0.3 + random.next() * 0.5)) * SECOND;
      if (random.next() < 0.13) year.likes.push({ time: reacted_at, link: view.link });
      if (random.next() < 0.018) year.favorites.push({ time: reacted_at, link: view.link });
      if (keeps_short_lists && random.next() < 0.02) year.shares.push({ time: reacted_at, link: view.link });
      if (random.next() < 0.011) {
        const post_link = get_post_link(view.link, random.weighted(DEMO_CREATORS));
        year.comments.push({ time: reacted_at, text: random.weighted(COMMENT_LINES), post_link });
      }
    }

    time += stay * SECOND;
  }
}

function get_post_link(link: string, creator: string) {
  return link.replace("www.tiktokv.com/share", `www.tiktok.com/@${creator}`);
}

/** Seconds until the next video: many quick swipes, most within half a minute, now and then a long one or a break. */
function get_stay_seconds(random: Random) {
  const kind = random.next();
  if (kind < 0.28) return 1 + Math.floor(random.next() * 3);
  if (kind < 0.955) return Math.max(3, Math.round(random.log_normal(16, 0.65)));
  if (kind < 0.995) return 60 + Math.floor(random.next() * 100);
  return 200 + Math.floor(random.next() * 500);
}

/** A video ID starts with its upload time in seconds, so links say how old each video was when it was shown. */
function create_link(shown_at: number, year: Demo_Year, random: Random) {
  if (random.next() < 0.05) {
    const seen_before = random.pick(year.favorites.length > 0 ? year.favorites.slice(-RECENT_FAVORITES) : year.views);
    if (seen_before) return seen_before.link;
  }

  const age_days = Math.min(2600, random.log_normal(5, 1.9));
  const uploaded_at = Math.floor((shown_at - age_days * DAY) / SECOND) - 60;
  const id = (BigInt(uploaded_at) << BigInt(32)) | BigInt(Math.floor(random.next() * 2 ** 32));
  return `https://www.tiktokv.com/share/video/${id}/`;
}

function create_messages(
  chat: (typeof DEMO_CHATS)[number],
  user_name: string,
  views: Demo_Event[],
  now: Date,
  random: Random,
): Demo_Message[] {
  const messages: Demo_Message[] = [];
  const last_midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  for (let days_ago = DAYS; days_ago >= 1; days_ago -= 1) {
    if (random.next() > chat.days_share) continue;
    const midnight = new Date(last_midnight);
    midnight.setDate(midnight.getDate() - days_ago);

    let time = at_hour(midnight, random.normal(19.5, 2.2));
    const count = 1 + Math.floor(random.next() * chat.messages_a_day * 2);
    for (let index = 0; index < count; index += 1) {
      const is_mine = random.next() < chat.sent_share;
      const shared_video = random.next() < (is_mine ? 0.1 : 0.75) ? random.pick(views) : undefined;
      messages.push({
        time,
        from: is_mine ? user_name : chat.name,
        content: shared_video?.link ?? random.weighted(CHAT_LINES),
      });
      time += Math.round(random.log_normal(70, 1)) * SECOND;
    }
  }

  return messages;
}
