import * as THREE from 'three';

/** Names and sizes of the attributes in one row, for example { position: 3, aSeed: 1 }. */
export type RowLayout = Record<string, number>;

export const rowLength = (layout: RowLayout) =>
  Object.values(layout).reduce((sum, size) => sum + size, 0);

export function setInterleaved<T extends THREE.BufferGeometry>(
  geometry: T,
  buffer: THREE.InterleavedBuffer,
  layout: RowLayout,
) {
  let offset = 0;
  for (const [name, size] of Object.entries(layout)) {
    geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, size, offset));
    offset += size;
  }
  return geometry;
}
