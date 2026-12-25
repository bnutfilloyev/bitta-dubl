import type { SceneContext } from '../../engine/types';
import type { Moment } from './moment';
import { drawNoise } from './noise-texture';

export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

export function createSharedUniforms({ uniforms: { uTime, uPower, uEye } }: SceneContext) {
  return {
    uTime,
    uPower,
    uEye,
    uPresence: { value: 0 },
    uNoise: { value: drawNoise() },
  };
}

export function updateSharedUniforms(shared: SharedUniforms, { presence }: Moment) {
  shared.uPresence.value = presence;
}
