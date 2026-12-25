import { lerp, plateau, smoothstep } from '../../engine/math';

/** Chairs and lamps are counted from the left. */
export const CHAIRS = 9;

const FIRST_STRIKE = 0.14;
/** From one lamp to the next. */
const INTERVAL = 0.058;
const STRIKE_LENGTH = 0.028;

/** The chairs that have a film bin, a monitor, tea or a mirror beside them. */
export const FILM_BIN_CHAIR = 4;
export const MONITOR_CHAIR = 5;
export const TEA_CHAIR = 7;
export const MIRROR_CHAIR = 8;

/** When the lamp of a chair strikes. */
export const strikesAt = (chair: number) => FIRST_STRIKE + INTERVAL * chair;

/** How many lamps after the strike of this one, negative before it. */
export const sinceStrike = (chair: number, t: number) => (t - strikesAt(chair)) / INTERVAL;

export interface Cues {
  /** brightness of the nine lamps, 1 = steady */
  lamps: number[];
  /** the evening in the door and the work light behind the flats */
  evening: number;
  /** the light from the centre of the stage, where the tenth chair stands */
  centerLight: number;
  /** 0..1, the lamps are up together for the group picture */
  groupPicture: number;
  /** brightness of the monitor with the wireframe, 1 = awake */
  monitor: number;
  /** the red lamp on the film camera blinks */
  recordLamp: number;
}

/**
 * The light of the scene. It follows the scroll, only the flicker of the lamps and the blinking of
 * the record lamp run with time.
 */
export function cuesAt(t: number, time: number): Cues {
  const goingDown = smoothstep(0.85, 0.905, t);
  const monitorStrike = strikesAt(MONITOR_CHAIR);
  const flicker = (lamp: number) =>
    1 + 0.012 * Math.sin(time * 9 + lamp * 5) * Math.sin(time * 3.1 + lamp);
  return {
    lamps: Array.from({ length: CHAIRS }, (_, lamp) => lampLevel(lamp, t) * flicker(lamp)),
    evening: lerp(lerp(1.35, 0.5, smoothstep(0.12, 0.28, t)), 0.22, goingDown),
    centerLight: 1.15 * goingDown,
    groupPicture: smoothstep(0.66, 0.75, t),
    monitor: lerp(0.45, 1, smoothstep(monitorStrike, monitorStrike + 0.02, t)),
    recordLamp: (time * 0.75) % 1 < 0.5 ? 1 : 0.04,
  };
}

/**
 * A misfire, a small overshoot, then the lamp sinks low while the next chairs get their light. All
 * nine rise together for the group picture and go out together at the end.
 */
export function lampLevel(lamp: number, t: number) {
  const strike = strikesAt(lamp);
  const progress = (t - strike) / STRIKE_LENGTH;
  if (progress <= 0) return 0;
  const misfire = 0.9 * plateau(progress, 0.26, 0.32, 0.38, 0.5);
  const overshoot = 0.18 * plateau(progress, 0.6, 0.9, 1.1, 2.4);
  const lit = Math.max(misfire, smoothstep(0.52, 0.86, progress) * (1 + overshoot));
  const sunk = plateau(t, strike + INTERVAL * 0.78, strike + INTERVAL * 1.3, 0.65, 0.725);
  return lit * (1 - 0.74 * sunk) * (1 - smoothstep(0.85, 0.895, t));
}
