import { clamp, smoothstep } from '../../../engine/math';
import { randomOf } from '../random-of';

/** All screens change their picture nine times. Every change runs over the wall as a wave. */
interface Change {
  /** when the first screen may change */
  start: number;
  /** how much later a screen changes, by its place: `across` is -1..1, `rise` 0..1 */
  delay: (across: number, rise: number) => number;
  /** up to this much later still, so that the wave is not a clean line */
  jitter: number;
  /** step and start of its row of random numbers */
  seed: [step: number, start: number];
}

const CHANGES: Change[] = [
  // the wall wakes up around the car
  {
    start: 0,
    delay: (across, rise) => Math.hypot(across * 1.05, (rise - 0.28) * 0.8) * 0.085,
    jitter: 0.035,
    seed: [13.7, 0],
  },
  // from left to right
  { start: 0.135, delay: (across) => (across + 1) * 0.03, jitter: 0.012, seed: [13.7, 5.1] },
  // out from the middle
  {
    start: 0.21,
    delay: (across, rise) => Math.hypot(across * 0.9, rise - 0.3) * 0.055,
    jitter: 0.01,
    seed: [13.7, 10.2],
  },
  // from the top down
  { start: 0.285, delay: (_, rise) => (1 - rise) * 0.045, jitter: 0.014, seed: [13.7, 15.3] },
  // from right to left
  { start: 0.365, delay: (across) => (1 - across) * 0.029, jitter: 0.012, seed: [13.7, 20.4] },
  // away from a diagonal
  {
    start: 0.445,
    delay: (across, rise) => Math.abs(across + rise - 0.5) * 0.05,
    jitter: 0.012,
    seed: [13.7, 25.5],
  },
  // all of them together become one large cover
  {
    start: 0.548,
    delay: (across, rise) => Math.hypot(across, (rise - 0.45) * 0.7) * 0.038,
    jitter: 0.006,
    seed: [5, 0],
  },
  // the street at night opens behind the car
  {
    start: 0.694,
    delay: (across, rise) => Math.hypot(across, (rise - 0.3) * 0.7) * 0.034,
    jitter: 0.006,
    seed: [1, 0],
  },
  // and the many covers come back
  { start: 0.872, delay: (across) => (1 - across) * 0.0225, jitter: 0.008, seed: [3, 0] },
];

/** The programme of a screen is the number of changes behind it. These two fill the whole wall. */
export const LARGE_COVER = 7;
export const STREET = 8;

/** The moments when a screen changes its picture. */
export const changesOf = (screen: number, across: number, rise: number) =>
  CHANGES.map(({ start, delay, jitter, seed: [step, first] }) => {
    const random = randomOf(screen * step + first);
    return start + delay(across, rise) + jitter * random;
  });

/** What one screen does at a moment. */
export interface ScreenCue {
  programme: number;
  /** 0..1, how much of the new picture shows */
  progress: number;
  /** 0..1, how badly the picture tears around a change */
  tear: number;
  /** 0..1, the bright crest of a wave that passes */
  crest: number;
  /** 0..1, how far the picture has turned into the street */
  street: number;
  /** 0..1, the even brightness that the screens keep during the street */
  evenness: number;
}

export function cueAt(changes: number[], t: number): ScreenCue {
  const next = changes.findIndex((change) => t < change);
  const programme = next < 0 ? changes.length : next;
  const nearest = Math.min(...changes.map((change) => Math.abs(t - change)));
  const crests = changes.slice(1).map((change) => crestAt(t - change));
  const [opens, closes] = [changes[STREET - 1], changes[STREET]];
  return {
    programme,
    progress: programme ? clamp((t - changes[programme - 1]) / 0.006 + 0.25) : 1,
    tear: Math.exp(-((nearest / 0.0048) ** 2)),
    crest: Math.max(...crests),
    street: smoothstep(opens, opens + 0.012, t) * (1 - smoothstep(closes, closes + 0.012, t)),
    evenness:
      smoothstep(opens, opens + 0.02, t) * (1 - smoothstep(closes - 0.01, closes + 0.01, t)),
  };
}

/** It rises at once and dies away slowly. */
const crestAt = (since: number) => Math.exp(-((since / (since > 0 ? 0.03 : 0.006)) ** 2));
