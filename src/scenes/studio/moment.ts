import type { Frame, SceneContext } from '../../engine/types';
import { cuesAt, type Cues } from './cues';

export interface Moment extends Frame, Cues {
  /** level of the lamps of the set without the `room` cue, 1 = as baked */
  power: number;
}

export const momentOf = (frame: Frame, { uniforms }: SceneContext): Moment => ({
  ...frame,
  ...cuesAt(frame.t, frame.time),
  power: uniforms.uPower.value,
});
