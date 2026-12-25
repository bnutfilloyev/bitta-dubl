import * as THREE from 'three';

/** A square texture that repeats in both directions. The pixels must match across its edges. */
export function repeatingTexture(pixels: Uint8Array, size: number) {
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
