import type * as THREE from 'three';
import { clamp } from '../../engine/math';
import type { Frame, SceneContext } from '../../engine/types';
import { cuesAt, type Cues } from './cues';

export interface Moment extends Frame, Cues {
  /** level of the lamps of the set, 1 = as baked */
  power: number;
  /** 0..1, brightness of all that hangs in the air: beams, glows and dust */
  airLevel: number;
  /** how far the street has come, in units of its own */
  travel: number;
  /** radians */
  wheelTurn: number;
  /** the camera in set space */
  eye: THREE.Vector3;
  isUpright: boolean;
}

/** `driven` is the time at the wheel in seconds: the street also moves when nobody scrolls. */
export function momentOf(frame: Frame, { uniforms, camera }: SceneContext, driven: number): Moment {
  const { t } = frame;
  const power = uniforms.uPower.value;
  return {
    ...frame,
    ...cuesAt(t),
    power,
    airLevel: clamp(power) * frame.presence,
    travel: t * 34 + driven * 1.5,
    wheelTurn: (t + driven) * 26,
    eye: uniforms.uEye.value,
    isUpright: camera.aspect < 1,
  };
}
