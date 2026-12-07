export type Weighted<T> = readonly (readonly [value: T, weight: number])[];

/** Random numbers that repeat for the same seed (mulberry32), so the demo tells the same story on every load. */
export function create_random(seed: number) {
  let state = seed;

  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };

  const standard_normal = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());

  return {
    next,
    normal: (mean: number, spread: number) => mean + standard_normal() * spread,
    log_normal: (median: number, spread: number) => median * Math.exp(standard_normal() * spread),
    pick: <T>(list: readonly T[]): T | undefined => list[Math.floor(next() * list.length)],
    weighted: <T>(options: Weighted<T>): T => {
      let left = next() * options.reduce((sum, [, weight]) => sum + weight, 0);
      for (const [value, weight] of options) {
        left -= weight;
        if (left < 0) return value;
      }
      return options[0]![0];
    },
  };
}
