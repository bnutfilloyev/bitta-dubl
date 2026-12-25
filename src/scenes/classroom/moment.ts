import * as THREE from 'three';
import { clamp } from '../../engine/math';
import type { Frame, SceneContext } from '../../engine/types';
import { cuesAt, type Cues } from './cues';

export interface Moment extends Frame, Cues {
  /** level of the lamps of the set, 1 = as baked */
  power: number;
  /** 0..1, brightness of all that glows or hangs in the air */
  airLevel: number;
  /** the camera and the direction to its right, in set space */
  eye: THREE.Vector3;
  cameraRight: THREE.Vector3;
}

export function momentOf(frame: Frame, { uniforms, camera }: SceneContext): Moment {
  const power = uniforms.uPower.value;
  return {
    ...frame,
    ...cuesAt(frame.t),
    power,
    airLevel: clamp(power) * frame.presence,
    eye: uniforms.uEye.value,
    cameraRight: new THREE.Vector3(1, 0, 0)
      .applyQuaternion(camera.quaternion)
      .transformDirection(uniforms.uWorldToSet.value),
  };
}
