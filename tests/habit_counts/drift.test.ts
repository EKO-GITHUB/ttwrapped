import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { generate_demo_data } from "@/demo_data_generator/generate_demo_data";
import { SCALE_IDS, Scale_Id } from "@/lib/habit_counts/scales";
import { build_state } from "@/stores/build_state";
import { join_exports } from "@/stores/join_exports";
import { validate_sections } from "@/stores/validate_sections";
import type { TikTok_Data } from "@/types/TikTok_Data_Schema";

type Entry = Record<string, unknown>;
type Export = Record<string, Record<string, Record<string, Entry[] | Record<string, Entry[]>>>>;
type Change = (entry: Entry, index: number) => Entry | null;

const DAY = 24 * 60 * 60 * 1000;
const demo_data: TikTok_Data = generate_demo_data();
const demo = JSON.stringify(demo_data);
const newest = Math.max(...demo_data["Your Activity"]["Watch History"].VideoList.map((video) => to_time(video.Date)));

const WATCH_HISTORY = ["Your Activity", "Watch History", "VideoList", "Date"] as const;
const LISTS: [Scale_Id, readonly [string, string, string, string]][] = [
  ["likes", ["Your Activity", "Like List", "ItemFavoriteList", "date"]],
  ["saves", ["Your Activity", "Favorite Videos", "FavoriteVideoList", "Date"]],
  ["sent", ["Your Activity", "Share History", "ShareHistoryList", "Date"]],
  ["searches", ["Your Activity", "Searches", "SearchList", "Date"]],
  ["comments", ["Comment", "Comments", "CommentsList", "date"]],
  ["received", ["Direct Message", "Direct Messages", "ChatHistory", "Date"]],
];

/** What TikTok could do to a list, after which its entries would be counted too low, too high or at other times. */
const CHANGES: Record<string, (date: string) => Change> = {
  "another date format": (date) =>
    change_date(date, (time) => to_iso(time).replace(/^(\d+)-(\d+)-(\d+)T(.{8}).*/, "$3/$2/$1 $4")),
  "another date format in some entries": (date) => (entry, index) =>
    index % 10 ? entry : { ...entry, [date]: to_iso(to_time(String(entry[date]))).slice(0, 10) },
  "seconds since 1970": (date) => change_date(date, (time) => String(time / 1000)),
  "no date in some entries": (date) => (entry, index) => (index % 5 ? entry : { ...entry, [date]: undefined }),
  "only the last months": (date) => (entry) => (to_time(String(entry[date])) > newest - 90 * DAY ? entry : null),
};

describe("sharing habits from a file TikTok changed", () => {
  const expected = get_steps(JSON.parse(demo) as Export);

  test("every habit of a file in the known format can be shared", () => {
    assert.deepEqual(Object.keys(expected ?? {}).sort(), [...SCALE_IDS].sort());
  });

  for (const [name, get_change] of Object.entries(CHANGES)) {
    test(`leaves a habit out: ${name}`, () => {
      for (const [scale, path] of LISTS) {
        assert.deepEqual(get_steps(change_list(path, get_change(path[3]))), without(expected, scale), scale);
      }
    });
  }

  test("shares nothing when the watch history is unusual, since everything is measured against it", () => {
    for (const [name, get_change] of Object.entries(without(CHANGES, "only the last months"))) {
      assert.equal(get_steps(change_list(WATCH_HISTORY, get_change("Date"))), null, name);
    }
    const without_seconds = change_date("Date", (time) => to_iso(time - (time % 60_000)).replace(/T(.{8}).*/, " $1"));
    assert.equal(get_steps(change_list(WATCH_HISTORY, without_seconds)), null);
    assert.equal(get_steps(change_list(WATCH_HISTORY, (entry) => ({ ...entry, Link: "https://tiktok.com/a" }))), null);
  });

  test("leaves out videos from friends when chats name them in another way", () => {
    const changed = change_list(["Direct Message", "Direct Messages", "ChatHistory"], (entry) => ({
      ...entry,
      Content: String(entry.Content).replace(/https?:\S+/g, "[video]"),
    }));
    assert.deepEqual(get_steps(changed), without(expected, "received"));
  });

  test("goes on with a date format it can read", () => {
    for (const [scale, path] of LISTS) {
      const changed = change_list(
        path,
        change_date(path[3], (time) => to_iso(time).replace(".000", "")),
      );
      assert.deepEqual(get_steps(changed), expected, scale);
    }
  });

  test("leaves a habit out that only the older of two files has", () => {
    const cut = (keep: (time: number) => boolean) =>
      [WATCH_HISTORY, ...LISTS.map(([, path]) => path)].reduce<Export>(
        (data, path) => change_list(path, (entry) => (keep(to_time(String(entry[path[3]]))) ? entry : null), data),
        JSON.parse(demo) as Export,
      );
    const older = cut((time) => time < newest - 180 * DAY);
    const newer = cut((time) => time >= newest - 180 * DAY);
    newer["Your Activity"]!["Loved Videos"] = newer["Your Activity"]!["Like List"]!;
    delete newer["Your Activity"]!["Like List"];
    const exports = [older, newer].map((data) => ({ sections: validate_sections(data), format: "json" as const }));
    const { sections, watch_gaps } = join_exports(exports);
    const { habit_steps } = build_state(sections, watch_gaps);
    assert.ok(habit_steps && !("likes" in habit_steps) && "comments" in habit_steps);
  });
});

function get_steps(data: Export) {
  return build_state(validate_sections(data)).habit_steps;
}

function without<Value>(record: Record<string, Value> | null | undefined, name: string): Record<string, Value> {
  return Object.fromEntries(Object.entries(record ?? {}).filter(([key]) => key !== name));
}

function change_list(path: readonly string[], change: Change, data = JSON.parse(demo) as Export) {
  const [section = "", subsection = "", name = ""] = path;
  const parent = data[section]![subsection]!;
  const list = parent[name]!;
  const apply = (entries: Entry[]) => entries.map(change).filter((entry) => entry !== null);
  parent[name] = Array.isArray(list)
    ? apply(list)
    : Object.fromEntries(Object.entries(list).map(([chat, entries]) => [chat, apply(entries)]));
  return data;
}

function change_date(name: string, write: (time: number) => string): Change {
  return (entry) => ({ ...entry, [name]: write(to_time(String(entry[name]))) });
}

function to_time(date: string) {
  return Date.parse(`${date.slice(0, 19).replace(" ", "T")}Z`);
}

function to_iso(time: number) {
  return new Date(time).toISOString();
}
