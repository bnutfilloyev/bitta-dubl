import * as THREE from 'three';
import type { SceneContext } from '../../../engine/types';

export type Painting = THREE.IUniform<THREE.Texture>;

/** One pixel of evening sky. It is mirrored if the file never arrives, null would be black. */
const PLAIN_SKY = new THREE.DataTexture(new Uint8Array([43, 60, 112, 255]), 1, 1);
PLAIN_SKY.needsUpdate = true;

/** The mountains on the backdrop once more, for everything that mirrors them. */
export function loadPainting(context: SceneContext) {
  const painting: Painting = { value: PLAIN_SKY };
  void context.loadTexture('mountains_1024.webp').then((texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    painting.value = texture;
  });
  return painting;
}
