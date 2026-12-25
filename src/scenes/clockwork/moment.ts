import type * as THREE from 'three';
import { clamp } from '../../engine/math';
import type { Frame, SceneContext } from '../../engine/types';
import { cuesAt, type Cues } from './cues';

export interface Moment extends Frame, Cues {
  /** level of the lamps of the set, 1 = as baked */
  power: number;
  /** 0..1, brightness of all that hangs in the air: beams, haze and snow */
  airLevel: number;
  /** false on the dark stretch of rail, where the sun need not be drawn */
  isInSight: boolean;
  /** the camera in set space */
  eye: THREE.Vector3;
}

export function momentOf(frame: Frame, { uniforms }: SceneContext): Moment {
  const power = uniforms.uPower.value;
  return {
    ...frame,
    ...cuesAt(frame.t, frame.time),
    power,
    airLevel: clamp(power) * frame.presence,
    isInSight: frame.presence > 0.01,
    eye: uniforms.uEye.value,
  };
}
