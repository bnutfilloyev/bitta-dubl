import type { SceneContext } from '../../engine/types';
import type { Moment } from './moment';
import { drawNoise } from './noise-texture';

export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

export function createSharedUniforms({ anchors, uniforms: { uTime, uPower, uEye } }: SceneContext) {
  return {
    uTime,
    uPower,
    uEye,
    uNoise: { value: drawNoise() },
    uGiantPosition: { value: anchors.giant },
    uGathered: { value: 0 },
    uEroded: { value: 0 },
    uGust: { value: 0 },
    /** grows with every gust, so sand that follows it never runs backwards */
    uBlown: { value: 0 },
    /** in pixels, for things that must not get thinner than one */
    uCanvasHeight: { value: 0 },
  };
}

export function updateSharedUniforms(
  shared: SharedUniforms,
  { gathered, eroded, gust, dt }: Moment,
  canvasHeight: number,
) {
  shared.uGathered.value = gathered;
  shared.uEroded.value = eroded;
  shared.uGust.value = gust;
  shared.uBlown.value += gust * dt;
  shared.uCanvasHeight.value = canvasHeight;
}
