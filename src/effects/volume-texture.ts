import * as THREE from 'three';

/** A cube of numbers that repeats in all directions, for smoke and haze in a ray march. */
export function volumeTexture(values: Uint8Array, size: number, format: THREE.PixelFormat) {
  const texture = new THREE.Data3DTexture(values, size, size, size);
  texture.format = format;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}
