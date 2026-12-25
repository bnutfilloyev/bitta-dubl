import * as THREE from 'three';
import type { SceneContext } from '../../engine/types';
import type { Layout } from './layout';
import { drawGirih } from './light/girih-mask';
import type { Moment } from './moment';

/** RoomLight moves the sun, the lamp and the shadows. */
export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

export function createSharedUniforms(
  { uniforms: { uTime, uPower, uTint, uEye, uWorldToSet } }: SceneContext,
  { window: { center, halfSize }, lattice, bench, stack, houseToSet }: Layout,
) {
  return {
    uTime,
    uPower,
    uTint,
    uEye,
    uWorldToSet,
    /** 0..1 inside the scene */
    uFilmTime: { value: 0 },
    /** 0..1, brightness of all that floats in the air */
    uAirLevel: { value: 0 },

    uWindow: { value: new THREE.Vector4(center.x, center.y, center.z, halfSize) },
    uGirih: { value: drawGirih(lattice) },
    uSunDirection: { value: new THREE.Vector3() },
    uSunColor: { value: new THREE.Color() },
    uPaleness: { value: 0 },

    uBenchMin: { value: bench.min },
    uBenchMax: { value: bench.max },
    uStackMin: { value: stack.min },
    uStackMax: { value: stack.max.clone() },
    uStackShade: { value: 1 },
    uSetToHouse: { value: houseToSet.clone().invert() },
    uWallShade: { value: 0 },
    uRoofShade: { value: 0 },

    uHouseLampColor: { value: new THREE.Color() },
    uLanternColor: { value: new THREE.Color() },
  };
}

/** All that floats and falls follows these two in its shaders. */
export function updateSharedUniforms(shared: SharedUniforms, { t, airLevel }: Moment) {
  shared.uFilmTime.value = t;
  shared.uAirLevel.value = airLevel;
}
