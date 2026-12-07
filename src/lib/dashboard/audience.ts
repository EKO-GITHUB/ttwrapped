import { t } from "@/i18n/texts";

export type Audience = "everyone" | "followers" | "friends" | "only_me" | "no_one";

const AUDIENCES = new Map<string, Audience>([
  ["everyone", "everyone"],
  ["public", "everyone"],
  ["followers", "followers"],
  ["friends", "friends"],
  ["friends only", "friends"],
  ["only me", "only_me"],
  ["private", "only_me"],
  ["no one", "no_one"],
  ["nobody", "no_one"],
]);

/** Who can see or do something, from TikTok's English word for it. Null for a word that isn't known. */
export function find_audience(value: string): Audience | null {
  return AUDIENCES.get(value.trim().toLowerCase()) ?? null;
}

export function describe_audience(audience: Audience) {
  return audience === "followers" ? t("activity.followers_followers") : t(`shared.audience_${audience}`);
}
