import { clamp } from '../../engine/math';
import type { Frame, SceneContext } from '../../engine/types';
import { cuesAt, type Cues } from './cues';

export interface Moment extends Frame, Cues {
  /** level of the lamps of the set, 1 = as baked */
  power: number;
  /** 0..1, how much of the dust and sand in the air shows */
  airLevel: number;
}

export const momentOf = (frame: Frame, { uniforms }: SceneContext): Moment => ({
  ...frame,
  ...cuesAt(frame.t, frame.time),
  power: uniforms.uPower.value,
  airLevel: clamp(frame.presence * 1.4),
});
