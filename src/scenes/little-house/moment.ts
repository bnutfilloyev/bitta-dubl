import { clamp } from '../../engine/math';
import type { Frame, SceneContext } from '../../engine/types';
import { cuesAt, type Cues } from './cues';

export interface Moment extends Frame, Cues {
  /** 0..1, brightness of the glows and of all that floats in the air */
  airLevel: number;
  /** the same for the haze before window and house, but it goes above 1 with the lamps */
  hazeLevel: number;
}

export function momentOf(frame: Frame, { uniforms }: SceneContext): Moment {
  const power = uniforms.uPower.value;
  return {
    ...frame,
    ...cuesAt(frame.t, frame.time),
    airLevel: clamp(power) * frame.presence,
    hazeLevel: power * frame.presence,
  };
}
