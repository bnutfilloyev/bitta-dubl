import { lerp, plateau, smoothstep } from '../../engine/math';

export interface Cues {
  /** level of the sky and the stage lamps, 1 = as baked */
  daylight: number;
  /** 0..1, the first sun on the peaks, the water and the deer */
  dawn: number;
  truck: {
    /** 0..1, the headlights strike and warm up */
    headlights: number;
    /** radians by which the beams still point past the scarf */
    sweep: number;
    /** brightness of the beams in the mist */
    beams: number;
    /** how much the light behind the scarf is reddened */
    redShaft: number;
    /** 0..1, the lamp in the cab catches the scarf as it flies past */
    cabLight: number;
  };
  deer: {
    /** 0..1, it steps out of the mist and into it again */
    presence: number;
    /** radians, the neck bends down to the water */
    headDown: number;
    /** radians, the head turns to the lens */
    headTurn: number;
  };
  /** 0 = the scarf is tied to the poplar, 1 = it has come loose */
  scarfLoose: number;
}

/** The scene as a function of the scroll position alone, so that it runs backwards as well. */
export function cuesAt(t: number): Cues {
  const dusk = lerp(1.06, 0.42, smoothstep(0.27, 0.4, t));
  const headlightsStrike = smoothstep(0.345, 0.352, t);
  // when the day has come the beams are faint, but the lens passes close to them at the end
  const beamsFade = lerp(1.35, 0.2, smoothstep(0.46, 0.62, t));
  return {
    daylight: lerp(dusk, 1, smoothstep(0.5, 0.82, t)),
    dawn: smoothstep(0.47, 0.7, t),
    truck: {
      headlights: headlightsStrike * (0.3 + 0.7 * smoothstep(0.354, 0.385, t)),
      sweep: lerp(0.4, 0.1, smoothstep(0.4, 0.8, t)),
      beams: beamsFade * lerp(1, 3.6, smoothstep(0.82, 0.94, t)),
      redShaft: lerp(1.6, 3.6, smoothstep(0.46, 0.62, t)),
      cabLight: smoothstep(0.8, 0.9, t),
    },
    deer: {
      presence: plateau(t, 0.43, 0.49, 0.69, 0.75),
      headDown: 1.75 * (1 - smoothstep(0.515, 0.6, t)),
      headTurn: 0.65 * smoothstep(0.6, 0.66, t),
    },
    scarfLoose: smoothstep(0.795, 0.872, t),
  };
}
