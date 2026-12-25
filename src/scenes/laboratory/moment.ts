import type { Frame, SceneContext } from '../../engine/types';
import { cuesAt, type Cues } from './cues';

export const EXPOSURE = 1.3;

export interface Moment extends Frame, Cues {
  /** level of the lamps of the set without the exposure, 1 = as baked */
  power: number;
  /** false on the dark stretch of rail, where nothing in the air need be drawn */
  isInSight: boolean;
}

export function momentOf(frame: Frame, { uniforms }: SceneContext): Moment {
  const cues = cuesAt(frame.t, frame.time);
  return {
    ...frame,
    ...cues,
    power: (uniforms.uPower.value * cues.lamps) / EXPOSURE,
    isInSight: frame.presence > 0.01,
  };
}
