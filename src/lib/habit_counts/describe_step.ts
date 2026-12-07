import { t } from "@/i18n/texts";
import { ANY, SCALES, Scale_Id, get_step_range } from "./scales";

export function get_scale_label(id: Scale_Id) {
  return t(`cards.habit_${id}`);
}

/** "none", "1 in 8 to 12 videos", "less than 1 a week". */
export function describe_step(id: Scale_Id, step: number) {
  const { unit } = SCALES[id];
  const { from, to } = get_step_range(id, step);
  const say = (edge: number) => (unit === "videos" ? Math.round(1 / edge) : edge);
  if (to === ANY) return t("cards.range_none");
  if (from === 0) return t(`cards.range_${unit}_below`, { count: say(to) });
  if (to === Infinity) return t(`cards.range_${unit}_above`, { count: say(from) });
  // 1/12 to 1/8 is "1 in 8 to 12".
  const [first, last] = unit === "videos" ? [to, from] : [from, to];
  return t(`cards.range_${unit}_between`, { from: say(first), to: say(last) });
}
