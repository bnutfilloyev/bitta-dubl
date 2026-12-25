import { plateau } from '../../engine/math';

export interface Cues {
  /** 0 = daylight, 1 = the lights are down and the drawings fly */
  darkness: number;
  /** level of the sun in the air, 1 = before the bell */
  sun: number;
}

export function cuesAt(t: number): Cues {
  const darkness = plateau(t, 0.325, 0.43, 0.785, 0.875);
  return {
    darkness,
    sun: (1 - 0.72 * darkness) * (1 + 0.3 * plateau(t, 0.81, 0.87, 0.9, 0.97)),
  };
}
