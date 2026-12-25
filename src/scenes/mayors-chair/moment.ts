import type { Frame, SceneContext } from '../../engine/types';
import { cuesAt, type Cues } from './cues';

/** Level of the set lamps at which the lights that are drawn live look right. */
const TUNED_POWER = 1.3;

export interface Moment extends Frame, Cues {
  /** level of the set lamps, 1 = as baked */
  power: number;
  /** the same for lights that are drawn live, about 1 when the lamps are up */
  livePower: number;
}

export function momentOf(frame: Frame, { uniforms }: SceneContext): Moment {
  const power = uniforms.uPower.value;
  return {
    ...frame,
    ...cuesAt(frame.t, frame.time),
    power,
    livePower: power / TUNED_POWER,
  };
}
