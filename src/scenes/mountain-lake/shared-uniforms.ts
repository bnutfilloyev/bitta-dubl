import * as THREE from 'three';
import type { SceneContext } from '../../engine/types';
import type { Moment } from './moment';

export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

export function createSharedUniforms({ anchors, uniforms: { uEye, uWorldToSet } }: SceneContext) {
  const { tree, headlight_left, headlight_right } = anchors;
  const scarfShadow: THREE.IUniform<THREE.Texture | null> = { value: null };
  return {
    uEye,
    uWorldToSet,
    uFullPower: { value: 1 },
    uDaylight: { value: 1 },
    uDawn: { value: 0 },
    uWindTime: { value: 0 },
    uGust: { value: 0 },
    uWindDirection: { value: new THREE.Vector2() },
    uTreeLean: { value: new THREE.Vector2() },
    uHeadlights: { value: [headlight_left, headlight_right] },
    // Truck turns and dims the headlights
    uHeadlightDirection: { value: new THREE.Vector3() },
    uHeadlightLevel: { value: 0 },
    // the trunk leans: where the beams cross it, it stands left of its foot
    uTrunk: { value: new THREE.Vector2(tree.x - 0.1, tree.z) },
    // Scarf brings its shadow map
    uScarfShadow: scarfShadow,
  };
}

export function updateSharedUniforms(
  shared: SharedUniforms,
  { power, daylight, dawn, wind, windTime }: Moment,
) {
  shared.uFullPower.value = power;
  shared.uDaylight.value = daylight;
  shared.uDawn.value = dawn;
  shared.uWindTime.value = windTime;
  shared.uGust.value = wind.gust;
  shared.uWindDirection.value.copy(wind.direction);
  shared.uTreeLean.value.copy(wind.lean);
}
