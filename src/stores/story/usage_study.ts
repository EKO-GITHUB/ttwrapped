import { t } from "@/i18n/texts";
import { Story_Stats } from "@/stores/story/story_types";

/**
 * Zannettou et al., "Analyzing User Engagement with TikTok's Short Format Video Recommendations using Data Donations"
 * (CHI 2024), section 5.1: videos a day in the watch histories of people recruited in January and February 2022.
 */
export const USAGE_STUDY = {
  people: 347,
  /** A quarter of them had fewer than the first, half fewer than the second, three quarters fewer than the third. */
  quartiles: [40.7, 89.9, 170.3],
  link: "https://arxiv.org/abs/2301.04945",
} as const;

const MIN_DAYS_OPENED = 7;
const SHARES = ["quarter", "half", "three_quarters"] as const;

/** The quarters of the study somebody can be in, from 0 (fewest videos) to 3. */
export type Study_Place = { lowest: number; highest: number };

/**
 * The study doesn't say whether days without TikTok count in its videos a day. So the place holds for both ways to count,
 * and it can be more than one quarter. Null when it could be any.
 */
export function get_study_place({ watch, period }: Story_Stats): Study_Place | null {
  if (!watch || watch.days_opened < MIN_DAYS_OPENED) return null;
  const get_quarter = (a_day: number) => USAGE_STUDY.quartiles.filter((quartile) => a_day >= quartile).length;
  const place = {
    lowest: get_quarter(watch.count / period.days),
    highest: get_quarter(watch.count / watch.days_opened),
  };
  return place.lowest === 0 && place.highest === 3 ? null : place;
}

/** What the place allows to say. */
export function describe_study_place({ lowest, highest }: Study_Place): string {
  const values = { people: USAGE_STUDY.people };
  if (lowest === 1 && highest === 2) return t("story.study_middle_half", values);
  if (lowest === 1 && highest === 1) return t("story.study_second_quarter", values);
  if (lowest === 2 && highest === 2) return t("story.study_third_quarter", values);
  return lowest > 0
    ? t(`story.study_${SHARES[lowest - 1]!}_had_fewer`, values)
    : t(`story.study_${SHARES[2 - highest]!}_had_more`, values);
}

/** The place in a few words, for a card. */
export function get_study_fact({ lowest, highest }: Study_Place) {
  if (lowest === 1 && highest === 2) return t("story.card_crowd_middle_half");
  return lowest > 0
    ? t(`story.card_crowd_more_than_${SHARES[lowest - 1]!}`)
    : t(`story.card_crowd_fewer_than_${SHARES[2 - highest]!}`);
}
