import { lerp, plateau, smoothstep } from '../../engine/math';
import { buildingAt, type Building } from './house/building';

export interface Cues {
  /** 0 = turquoise dawn, 1 = the gold of the day */
  day: number;
  /** 0..1, the last ray turns red */
  sunset: number;
  /** 0..1, the sun leaves and the blue hour begins */
  dusk: number;
  /** strength of the sun, on the scale of the baked light */
  sun: number;
  building: Building;
  /** how far the leaves of the door stand open, in radians */
  doorAngle: number;
  /** light of the lamp in the house, trembles around 1 */
  lamp: number;
  /** 0..1, gold leaves the tin box */
  savings: number;
  /** light of the fire in the stove, trembles around 0.8 */
  fire: number;
  /** 0..1, the film lamp at the edge of the set, seen on arrival and on leaving */
  stageLamp: number;
}

/** The day follows the scroll in both directions. Only sun and flames tremble with the time. */
export function cuesAt(t: number, time: number): Cues {
  const dusk = smoothstep(0.795, 0.846, t);
  const shimmer = 1 + 0.025 * Math.sin(time * 0.37) + 0.015 * Math.sin(time * 0.91);
  return {
    day: smoothstep(0.2, 0.47, t),
    sunset: smoothstep(0.74, 0.83, t),
    dusk,
    sun: lerp(7.4, 6.6, smoothstep(0.1, 0.5, t)) * (1 - dusk) * shimmer,
    building: buildingAt(t),
    doorAngle: 0.95 * smoothstep(0.805, 0.87, t),
    lamp: lampAt(t, time),
    savings: plateau(t, 0.125, 0.165, 0.24, 0.345),
    fire: 0.82 + 0.18 * Math.sin(time * 5.1 + Math.sin(time * 2.3) * 2) * Math.sin(time * 1.7),
    stageLamp: 0.8 * smoothstep(0.9, 1, t) + 0.15 * (1 - smoothstep(0.05, 0.2, t)),
  };
}

/** The wick catches with a flicker that belongs to the scroll, then the flame trembles in time. */
function lampAt(t: number, time: number) {
  const catching = 1 - smoothstep(0.852, 0.872, t);
  const flicker = 1 - 0.12 * catching * (0.5 + 0.5 * Math.sin(t * 900));
  const tremble =
    1 + 0.035 * Math.sin(time * 7.3) * Math.sin(time * 3.1) + 0.02 * Math.sin(time * 13);
  return smoothstep(0.843, 0.872, t) * flicker * tremble;
}
