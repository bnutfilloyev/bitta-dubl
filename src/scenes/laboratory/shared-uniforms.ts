import * as THREE from 'three';
import type { SceneContext } from '../../engine/types';
import { cloudNoise } from './cloud-noise';
import type { Moment } from './moment';

export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

/** What the potion itself and the brightest spots in it look like, before and after the mishap. */
const BODY = { green: new THREE.Color(0.035, 0.92, 0.13), pink: new THREE.Color(1, 0.035, 0.3) };
const SPARKLE = { green: new THREE.Color(0.34, 1, 0.26), pink: new THREE.Color(1, 0.22, 0.5) };

export function createSharedUniforms({ uniforms: { uTime, uEye, uWorldToSet } }: SceneContext) {
  return {
    uTime,
    uEye,
    uWorldToSet,
    uNoise: { value: cloudNoise() },
    uPresence: { value: 0 },
    uPink: { value: 0 },
    uPotionColor: { value: new THREE.Color() },
    uSparkleColor: { value: new THREE.Color() },
  };
}

export function updateSharedUniforms(shared: SharedUniforms, { presence, pink }: Moment) {
  shared.uPresence.value = presence;
  shared.uPink.value = pink;
  shared.uPotionColor.value.lerpColors(BODY.green, BODY.pink, pink);
  shared.uSparkleColor.value.lerpColors(SPARKLE.green, SPARKLE.pink, pink);
}
