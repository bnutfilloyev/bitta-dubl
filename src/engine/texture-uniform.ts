import type * as THREE from 'three';
import type { SceneContext } from './types';

/**
 * A uniform for one more texture of the set. It keeps its start value if the file never arrives,
 * and null is black.
 */
export function textureUniform(
  context: SceneContext,
  name: string,
  start: THREE.Texture | null = null,
) {
  const uniform: THREE.IUniform<THREE.Texture | null> = { value: start };
  void context.loadTexture(name).then((texture) => {
    uniform.value = texture;
  });
  return uniform;
}
