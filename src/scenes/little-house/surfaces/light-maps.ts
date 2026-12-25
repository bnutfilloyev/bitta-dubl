import * as THREE from 'three';
import { textureUniform } from '../../../engine/texture-uniform';
import type { SceneContext } from '../../../engine/types';
import type { LightRange } from '../layout';

/** One pixel: no more light, no shadow. It stays if the file never arrives, null would be black. */
const NO_LIGHT_MAPS = new THREE.DataTexture(new Uint8Array([0, 0, 255, 255]), 1, 1);
NO_LIGHT_MAPS.needsUpdate = true;

/** The second and third texture of a part, for live-light.glsl. */
export function liveLightMaps(
  context: SceneContext,
  part: string,
  { sun_bounce, house_lamp }: LightRange,
) {
  // 'bake_env' has 'alb_env' and 'aux_env' beside it
  const name = part.replace(/^[a-z]+_/, '');
  return {
    uAlbedo: textureUniform(context, `alb_${name}`),
    uLightMaps: textureUniform(context, `aux_${name}`, NO_LIGHT_MAPS),
    uLightRange: { value: new THREE.Vector2(sun_bounce, house_lamp) },
  };
}
