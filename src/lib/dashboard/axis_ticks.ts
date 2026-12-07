const STEPS = [1, 2, 2.5, 5, 10];

/** Round numbers from 0 to just above the highest value, in at most three even steps: 93 → 0, 50, 100. */
export function get_axis_ticks(highest: number): number[] {
  if (highest <= 0) return [0, 1];
  if (highest <= 2) return highest <= 1 ? [0, 1] : [0, 1, 2];

  const magnitude = 10 ** Math.floor(Math.log10(highest / 2));
  const step = STEPS.map((factor) => factor * magnitude).find(
    (candidate) => Number.isInteger(candidate) && Math.ceil(highest / candidate) <= 3,
  );
  if (!step) return [0, Math.ceil(highest)];
  return Array.from({ length: Math.ceil(highest / step) + 1 }, (_, index) => index * step);
}
