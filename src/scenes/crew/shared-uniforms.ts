import type { SceneContext } from '../../engine/types';
import { CHAIRS } from './cues';
import type { Moment } from './moment';

export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

export function createSharedUniforms({ uniforms: { uTime, uPower } }: SceneContext) {
  return {
    uTime,
    uPower,
    uLampLevel: { value: new Array<number>(CHAIRS).fill(0) },
    uEvening: { value: 0 },
    uCenterLight: { value: 0 },
  };
}

export function updateSharedUniforms(
  shared: SharedUniforms,
  { lamps, evening, centerLight }: Moment,
) {
  shared.uLampLevel.value = lamps;
  shared.uEvening.value = evening;
  shared.uCenterLight.value = centerLight;
}
