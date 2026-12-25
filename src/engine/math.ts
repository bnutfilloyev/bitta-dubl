export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const smoothstep = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Rises over [riseStart, riseEnd], holds at 1, falls over [fallStart, fallEnd]. */
export const plateau = (
  x: number,
  riseStart: number,
  riseEnd: number,
  fallStart: number,
  fallEnd: number,
) => smoothstep(riseStart, riseEnd, x) * (1 - smoothstep(fallStart, fallEnd, x));

/** Share of the remaining distance to cover in one frame, the same at any frame rate. */
export const approach = (rate: number, dt: number) => 1 - Math.exp(-dt * rate);
