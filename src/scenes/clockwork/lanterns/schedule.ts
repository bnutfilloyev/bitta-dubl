import { smoothstep } from '../../../engine/math';

/** The lanterns, counted from the left, in the order in which they catch: from the hat outwards. */
export const LIGHTING_ORDER = [3, 4, 2, 5, 1, 6, 0];

const FIRST = 0.46;
const INTERVAL = 0.0575;

/** The moment at which each lantern catches, from left to right. */
export const CATCHES_AT = LIGHTING_ORDER.map(
  (_, lantern) => FIRST + INTERVAL * LIGHTING_ORDER.indexOf(lantern),
);

/** Brightness of a flame. It flares up as it catches and settles at 1. */
export function flameAt(t: number, catchesAt: number) {
  const flare = 1.5 * (1 - smoothstep(catchesAt + 0.008, catchesAt + 0.05, t));
  return smoothstep(catchesAt, catchesAt + 0.014, t) * (1 + flare);
}

/** How many sevenths of the dial's rim are warm. Each lantern warms one when its sparks arrive. */
export const thawedAt = (t: number) =>
  CATCHES_AT.reduce(
    (sum, catchesAt) => sum + smoothstep(catchesAt + 0.045, catchesAt + 0.075, t),
    0,
  );
