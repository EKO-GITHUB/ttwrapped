import type { Txt_File } from "./parse_txt_export";

type Chat = { title: string; body: string };

/** Two lines: any label and a date, any label and a link to a video. */
const WATCHED_VIDEO =
  /^[^:：\n]{1,100}[:：]{1,2}[^\S\n]*(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})(?: UTC)?[^\S\n]*\n[^:：\n]{1,100}[:：]{1,2}[^\S\n]*(https?:\/\/\S*tiktok\S*\/video\/\d+\S*)[^\S\n]*$/gm;
const CHAT_START = /^>>>(?=.*[:：]\s*$)/m;
const CHAT_MESSAGE = /^\[?\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?: UTC)?\]? ([^:]+):/gm;

const FEWEST_VIDEOS = 10;
/**
 * In seconds. Likes, favorites and reposts look the same as a watch history, but only there does the next entry usually
 * come within a minute: the typical pause is about 10 seconds between videos and hours between likes.
 */
const LONGEST_TYPICAL_PAUSE = 60;

/**
 * TikTok translates the names of its TXT files and every label in them. Two of them can be told by what is in them, in any
 * language and under any name: the watch history and the chats. They are returned as TikTok writes them in English. The
 * others are left out, since likes, favorites and reposts can't be told apart, and neither can comments and searches.
 */
export function recognize_txt(text: string): Txt_File | null {
  const lines = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  return read_watch_history(lines) ?? read_direct_messages(lines);
}

function read_watch_history(text: string): Txt_File | null {
  const videos = Array.from(text.matchAll(WATCHED_VIDEO), ([, date = "", link = ""]) => ({ date, link }));
  const line_count = text.match(/\S.*$/gm)?.length ?? 0;
  if (videos.length < FEWEST_VIDEOS || line_count > videos.length * 2) return null;
  if (get_typical_pause(videos.map(({ date }) => date)) > LONGEST_TYPICAL_PAUSE) return null;
  return {
    path: "Watch History.txt",
    text: videos.map(({ date, link }) => `Date: ${date}\nLink: ${link}\n`).join("\n"),
  };
}

function get_typical_pause(dates: string[]) {
  const times = dates.map((date) => Date.parse(`${date.replace(" ", "T")}Z`) / 1000).sort((a, b) => a - b);
  const pauses = times.slice(1).map((time, index) => time - times[index]!);
  return pauses.sort((a, b) => a - b)[Math.floor(pauses.length / 2)] ?? Infinity;
}

/** "Chat History with sunny_sam" in any language: the words around a name are the same for every chat. */
function read_direct_messages(text: string): Txt_File | null {
  const chats = text
    .split(CHAT_START)
    .slice(1)
    .map((part): Chat => {
      const [title = ""] = part.split("\n", 1);
      return { title: title.trim().replace(/\s*[:：]+$/, ""), body: part.slice(title.length) };
    });

  const around_name = find_words_around_name(chats);
  if (!around_name) return null;
  const { before, after } = around_name;
  const named = chats.filter(
    ({ title }) => title.length > before.length + after.length && title.startsWith(before) && title.endsWith(after),
  );
  return {
    path: "Direct Messages.txt",
    text: named
      .map(({ title, body }) => {
        const name = title.slice(before.length, title.length - after.length);
        return `>>> Chat History with ${name}::${body}`;
      })
      .join(""),
  };
}

/** From a chat in which the other person wrote something, since their name is also in front of their messages. */
function find_words_around_name(chats: Chat[]) {
  for (const { title, body } of chats) {
    const senders = new Set(Array.from(body.matchAll(CHAT_MESSAGE), ([, sender]) => sender));
    const name = title.split(/\s+/).find((word) => senders.has(word));
    if (!name) continue;
    const start = ` ${title} `.indexOf(` ${name} `);
    return { before: title.slice(0, start), after: title.slice(start + name.length) };
  }
  return null;
}
