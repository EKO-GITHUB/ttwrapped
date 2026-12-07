import { parse_export_date } from "@/lib/export_date";
import { App_Data_Schema, type Direct_Message, type Your_Activity } from "@/types/App_Data_Schema";
import { section_configs } from "./constants";
import { file_errors } from "./load_error";
import { Schema_Issue, Subsection_Ref, did_subsection_fall_back } from "./schema_drift";
import type { Export_Format, Loaded_Format, Validated_Sections, Watch_Gap } from "./types";

export type Read_Export = { sections: Validated_Sections; format: Export_Format; has_unknown_files?: boolean };

export type Joined_Export = {
  sections: Validated_Sections;
  format: Loaded_Format;
  watch_gaps: Watch_Gap[];
  has_unknown_files: boolean;
};

type Get_Key<Item> = (item: Item) => string;

type Subsections = Record<string, unknown>;

const DAY = 24 * 60 * 60 * 1000;

/** Exports that follow each other rarely meet to the minute. */
const LONGEST_PAUSE = 2 * DAY;

const get_video_key: Get_Key<{ Date: string; Link: string }> = ({ Date, Link }) => `${to_time_key(Date)} ${Link}`;
const get_like_key: Get_Key<{ date: string; link: string }> = ({ date, link }) => `${to_time_key(date)} ${link}`;

/**
 * Joins exports of one account. TikTok leaves out watch history and searches older than about 180 days, so a whole year
 * takes two exports. What somebody did is joined without what both files have; everything that can change (the profile,
 * followers, settings, posts and their likes) is from the newest file that has it.
 *
 * Throws a `File_Error` when the files are from different accounts.
 */
export function join_exports(exports: readonly Read_Export[]): Joined_Export {
  const [newest, ...older] = exports.toSorted((a, b) => get_last_time(b.sections) - get_last_time(a.sections));
  if (!newest) throw file_errors.other_json();

  const has_unknown_files = exports.some((read) => read.has_unknown_files);
  let joined: Joined_Export = { ...newest, watch_gaps: [], has_unknown_files };
  for (const { sections, format } of older) {
    const is_same_account = have_same_username(joined.sections, sections) || do_overlap(joined.sections, sections);
    if (!is_same_account) throw file_errors.two_accounts();
    joined = {
      format: format === joined.format ? format : "mixed",
      watch_gaps: [...joined.watch_gaps, ...find_gap(joined.sections, sections)],
      sections: join_two(joined.sections, sections),
      has_unknown_files,
    };
  }
  return joined;
}

function join_two(newer: Validated_Sections, older: Validated_Sections): Validated_Sections {
  const joined = fill_in_missing(newer, older);

  if (joined.your_activity && older.your_activity) {
    joined.your_activity = join_activity(joined.your_activity, older.your_activity);
  }
  if (joined.comment && older.comment) {
    joined.comment = {
      Comments: {
        CommentsList: join_lists(
          joined.comment.Comments.CommentsList,
          older.comment.Comments.CommentsList,
          ({ date, comment }) => `${to_time_key(date)} ${comment}`,
        ),
      },
    };
  }
  if (joined.direct_message && older.direct_message) {
    joined.direct_message = join_chats(joined.direct_message, older.direct_message);
  }
  if (joined.tiktok_shop && older.tiktok_shop) {
    joined.tiktok_shop = {
      ...joined.tiktok_shop,
      "Product Browsing History": {
        ProductBrowsingHistories: join_lists(
          joined.tiktok_shop["Product Browsing History"].ProductBrowsingHistories,
          older.tiktok_shop["Product Browsing History"].ProductBrowsingHistories,
          ({ browsing_date, product_name, shop_name }) => `${to_time_key(browsing_date)} ${product_name} ${shop_name}`,
        ),
      },
    };
  }
  if (joined.ads_and_data && older.ads_and_data) {
    joined.ads_and_data = {
      ...joined.ads_and_data,
      "Off TikTok Activity": {
        OffTikTokActivityDataList: join_lists(
          joined.ads_and_data["Off TikTok Activity"].OffTikTokActivityDataList,
          older.ads_and_data["Off TikTok Activity"].OffTikTokActivityDataList,
          ({ TimeStamp, Source, Event }) => `${to_time_key(TimeStamp)} ${Source} ${Event}`,
        ),
      },
    };
  }
  if (joined.tiktok_live && older.tiktok_live) {
    joined.tiktok_live = {
      ...joined.tiktok_live,
      "Watch Live History": {
        WatchLiveMap: {
          ...older.tiktok_live["Watch Live History"].WatchLiveMap,
          ...joined.tiktok_live["Watch Live History"].WatchLiveMap,
        },
      },
    };
  }
  return joined;
}

/**
 * The newer file with every subsection it lacks from the older one, and what was noted about that subsection there. A loose
 * TXT file lacks nearly all of them.
 */
function fill_in_missing(newer: Validated_Sections, older: Validated_Sections): Validated_Sections {
  const joined = { ...newer };

  for (const { key, data_key } of section_configs) {
    const older_section: Subsections | null = older[key];
    if (!older_section) continue;

    const newer_section: Subsections | null = newer[key];
    const is_lacking = (issues: Schema_Issue[], subsection: string) =>
      did_subsection_fall_back(issues, { section: data_key, subsection } as Subsection_Ref);
    const taken = Object.keys(App_Data_Schema.shape[data_key].shape).filter((subsection) => {
      if (!newer_section) return true;
      const is_in_older = older_section[subsection] !== undefined && !is_lacking(older.schema_issues, subsection);
      const is_in_newer = newer_section[subsection] !== undefined && !is_lacking(newer.schema_issues, subsection);
      return is_in_older && !is_in_newer;
    });
    if (taken.length === 0) continue;

    const is_about_taken = ({ section, path }: Schema_Issue) =>
      section === data_key && (path[0] === undefined || taken.includes(path[0]));
    Object.assign(joined, {
      [key]: { ...newer_section, ...Object.fromEntries(taken.map((name) => [name, older_section[name]])) },
      [`${key}_is_valid`]: true,
      schema_issues: [
        ...joined.schema_issues.filter((issue) => !is_about_taken(issue)),
        ...older.schema_issues.filter(is_about_taken),
      ],
    });
  }
  return joined;
}

function join_activity(newer: Your_Activity, older: Your_Activity): Your_Activity {
  return {
    ...newer,
    "Watch History": {
      VideoList: join_lists(newer["Watch History"].VideoList, older["Watch History"].VideoList, get_video_key),
    },
    "Like List": {
      ItemFavoriteList: join_lists(
        newer["Like List"].ItemFavoriteList,
        older["Like List"].ItemFavoriteList,
        get_like_key,
      ),
    },
    "Favorite Videos": {
      FavoriteVideoList: join_lists(
        newer["Favorite Videos"].FavoriteVideoList,
        older["Favorite Videos"].FavoriteVideoList,
        get_video_key,
      ),
    },
    Reposts: (newer.Reposts ?? older.Reposts) && {
      RepostList: join_lists(newer.Reposts?.RepostList ?? [], older.Reposts?.RepostList ?? [], get_video_key),
    },
    "Share History": {
      ShareHistoryList: join_lists(
        newer["Share History"].ShareHistoryList,
        older["Share History"].ShareHistoryList,
        ({ Date, SharedContent, Method }) => `${to_time_key(Date)} ${SharedContent} ${Method}`,
      ),
    },
    Searches: {
      SearchList: join_lists(
        newer.Searches.SearchList,
        older.Searches.SearchList,
        ({ Date, SearchTerm }) => `${to_time_key(Date)} ${SearchTerm}`,
      ),
    },
    "Login History": {
      LoginHistoryList: join_lists(
        newer["Login History"].LoginHistoryList,
        older["Login History"].LoginHistoryList,
        ({ Date, IP }) => `${to_time_key(Date)} ${IP}`,
      ),
    },
  };
}

function join_chats(newer: Direct_Message, older: Direct_Message): Direct_Message {
  const chats = { ...older["Direct Messages"].ChatHistory };
  for (const [name, messages] of Object.entries(newer["Direct Messages"].ChatHistory)) {
    chats[name] = join_lists(
      messages,
      chats[name] ?? [],
      ({ Date, From, Content }) => `${to_time_key(Date)} ${From} ${Content}`,
    );
  }
  return { "Direct Messages": { ChatHistory: chats } };
}

/** An entry that a list has twice stays there twice, so a file joined with itself doesn't change. */
function join_lists<Item>(newer: Item[], older: Item[], get_key: Get_Key<Item>): Item[] {
  if (newer === older) return newer;
  const known = new Map<string, number>();
  for (const item of newer) {
    const key = get_key(item);
    known.set(key, (known.get(key) ?? 0) + 1);
  }
  const only_older = older.filter((item) => {
    const key = get_key(item);
    const left = known.get(key) ?? 0;
    known.set(key, left - 1);
    return left <= 0;
  });
  return newer.concat(only_older);
}

/** TikTok writes the same moment with and without " UTC". */
function to_time_key(date: string) {
  const time = parse_export_date(date);
  return Number.isNaN(time) ? date : time;
}

function have_same_username(a: Validated_Sections, b: Validated_Sections) {
  const username = get_username(a);
  return !username || !get_username(b) || username === get_username(b);
}

function get_username({ profile }: Validated_Sections) {
  return profile?.["Profile Info"].ProfileMap.userName;
}

/** Somebody who changed their username still has the same likes. */
function do_overlap(a: Validated_Sections, b: Validated_Sections) {
  const likes = new Set(a.your_activity?.["Like List"].ItemFavoriteList.map(get_like_key));
  return b.your_activity?.["Like List"].ItemFavoriteList.some((like) => likes.has(get_like_key(like))) ?? false;
}

/** A pause as long as others of the same person isn't taken for missing days. */
function find_gap(newer: Validated_Sections, older: Validated_Sections): Watch_Gap[] {
  const [newer_times, older_times] = [get_watch_times(newer), get_watch_times(older)];
  const first_after = newer_times[0];
  const last_before = older_times.at(-1);
  if (first_after === undefined || last_before === undefined) return [];
  const usual = Math.max(LONGEST_PAUSE, find_longest_pause(newer_times), find_longest_pause(older_times));
  return first_after - last_before > usual ? [{ last_before, first_after }] : [];
}

function find_longest_pause(times: Float64Array) {
  let longest = 0;
  for (let index = 1; index < times.length; index += 1) longest = Math.max(longest, times[index]! - times[index - 1]!);
  return longest;
}

function get_last_time(sections: Validated_Sections) {
  const likes = sections.your_activity?.["Like List"].ItemFavoriteList ?? [];
  return get_watch_times(sections).at(-1) ?? sort_times(likes.map(({ date }) => date)).at(-1) ?? -Infinity;
}

function get_watch_times({ your_activity }: Validated_Sections) {
  return sort_times((your_activity?.["Watch History"].VideoList ?? []).map((video) => video.Date));
}

function sort_times(dates: string[]) {
  return Float64Array.from(dates, parse_export_date)
    .filter((time) => !Number.isNaN(time))
    .sort();
}
