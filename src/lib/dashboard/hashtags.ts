import { is_plausible_time, parse_export_date } from "@/lib/export_date";
import { get_web_address } from "@/lib/given_text";
import { to_loose_name } from "@/stores/read_value";
import type { Your_Activity } from "@/types/App_Data_Schema";

type Listed_Hashtags = Your_Activity["Hashtag"]["HashtagList"];

export type Hashtag = { name: string; link: string };

/** `name` is empty when the export doesn't have it. `saved` is in milliseconds, or null when there is no usable date. */
export type Favorite_Hashtag = Hashtag & { saved: number | null };

export function unique_hashtags(hashtags: Listed_Hashtags): Hashtag[] {
  const by_name = new Map<string, Hashtag>();
  for (const hashtag of hashtags) {
    const name = hashtag.HashtagName.trim().replace(/^#/, "");
    if (!name || by_name.has(name)) continue;
    by_name.set(name, { name, link: hashtag.HashtagLink.trim() });
  }
  return Array.from(by_name.values());
}

/**
 * TikTok gives a favorite hashtag by its name, or only by its link. That has the name ("https://www.tiktok.com/tag/moss")
 * or just a number ("https://m.tiktok.com/h5/share/tag/229207.html"), which `listed` may have next to the name.
 */
export function unique_favorite_hashtags(favorites: unknown[], listed: Listed_Hashtags): Favorite_Hashtag[] {
  const names_by_number = new Map<string, string>();
  for (const { name, link } of unique_hashtags(listed)) {
    const number = get_hashtag_number(link);
    if (number) names_by_number.set(number, name);
  }

  const by_key = new Map<string, Favorite_Hashtag>();
  for (const favorite of favorites) {
    const hashtag = read_favorite_hashtag(favorite, names_by_number);
    if (!hashtag) continue;
    const key = get_hashtag_key(hashtag);
    if (!by_key.has(key)) by_key.set(key, hashtag);
  }
  return Array.from(by_key.values());
}

/** What tells hashtags apart: the name, or the link of one without a name. */
export function get_hashtag_key({ name, link }: Hashtag): string {
  return name || link;
}

function read_favorite_hashtag(favorite: unknown, names_by_number: Map<string, string>): Favorite_Hashtag | null {
  if (typeof favorite === "string") {
    const name = favorite.trim().replace(/^#/, "");
    return name ? { name, link: "", saved: null } : null;
  }
  if (!favorite || typeof favorite !== "object") return null;

  const texts = new Map<string, string>();
  for (const [key, value] of Object.entries(favorite)) {
    if (typeof value === "string") texts.set(to_loose_name(key), value.trim());
  }
  const link = get_web_address(texts.get("hashtaglink") ?? texts.get("link"));
  const number = get_hashtag_number(link);
  const name =
    texts.get("hashtagname")?.replace(/^#/, "") ||
    (number ? (names_by_number.get(number) ?? "") : get_name_in_link(link));
  if (!name && !link) return null;

  const saved = parse_export_date(texts.get("date") ?? "");
  return { name, link, saved: is_plausible_time(saved) ? saved : null };
}

/** Only in links to share: "https://www.tiktok.com/tag/2020" is the hashtag #2020. */
function get_hashtag_number(link: string) {
  return /\/share\/(?:tag|challenge)\/(\d+)(?:\.html)?(?:[/?#]|$)/.exec(link)?.[1];
}

function get_name_in_link(link: string) {
  const name = /\/tag\/([^/?#]+)/.exec(link)?.[1] ?? "";
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}
