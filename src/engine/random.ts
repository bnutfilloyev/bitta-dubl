/** Repeatable random numbers, 0..1, for what has to look the same on every visit. */
export function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
