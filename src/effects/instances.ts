import * as THREE from 'three';
import { rowLength, setInterleaved, type RowLayout } from './interleaved';

/** Draws `shape` once for every row of the attributes. */
export function instances(shape: THREE.BufferGeometry, attributes: Record<string, number[][]>) {
  const geometry = instancesOf(shape);
  for (const [name, rows] of Object.entries(attributes)) {
    const values = new Float32Array(rows.flat());
    geometry.setAttribute(name, new THREE.InstancedBufferAttribute(values, rows[0].length));
  }
  return geometry;
}

/** The same for rows that hold all attributes one after the other, as in a baked file. */
export function interleavedInstances(
  shape: THREE.BufferGeometry,
  values: THREE.TypedArray,
  layout: RowLayout,
) {
  const buffer = new THREE.InstancedInterleavedBuffer(values, rowLength(layout));
  return setInterleaved(instancesOf(shape), buffer, layout);
}

function instancesOf(shape: THREE.BufferGeometry) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(shape.index);
  for (const [name, attribute] of Object.entries(shape.attributes)) {
    geometry.setAttribute(name, attribute);
  }
  return geometry;
}
