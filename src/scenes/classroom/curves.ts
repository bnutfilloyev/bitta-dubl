/** Smooth way from one value to the next. `leaving` and `arriving` are the slopes at its ends. */
export function hermite(from: number, to: number, leaving: number, arriving: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * from +
    (t3 - 2 * t2 + t) * leaving +
    (-2 * t3 + 3 * t2) * to +
    (t3 - t2) * arriving
  );
}
