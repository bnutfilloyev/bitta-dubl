import * as THREE from 'three';
import { rowLength, setInterleaved, type RowLayout } from './interleaved';

/** Random places in a unit cube, with a random number for each. The shader spreads them out. */
export const scatteredPoints = (count: number) =>
  interleavedPoints(Float32Array.from({ length: count * 4 }, Math.random), {
    position: 3,
    aSeed: 1,
  });

/** One point for each row of numbers. The layout has to name a `position`. */
export function interleavedPoints(values: THREE.TypedArray, layout: RowLayout) {
  const buffer = new THREE.InterleavedBuffer(values, rowLength(layout));
  return setInterleaved(new THREE.BufferGeometry(), buffer, layout);
}

/** Point sizes are in canvas pixels, and the height of the canvas changes with the quality. */
export function followCanvasHeight(
  points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>,
) {
  const size = new THREE.Vector2();
  points.onBeforeRender = (renderer) => {
    points.material.uniforms.uCanvasHeight.value = renderer.getDrawingBufferSize(size).y;
  };
}
