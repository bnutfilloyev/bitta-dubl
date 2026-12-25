import * as THREE from 'three';
import type { Vec3 } from '../../../engine/types';

const NOSE: Vec3 = [0.5, 0, 0];
const KEEL: Vec3 = [-0.43, -0.15, 0];

/** The folded paper on one side of the keel. */
function half(side: 1 | -1): Vec3[] {
  const fold: Vec3 = [-0.5, 0, side * 0.025];
  const wing: Vec3 = [-0.47, 0.075, side * 0.19];
  const tip: Vec3 = [-0.4, 0.045, side * 0.37];
  return [NOSE, fold, wing, NOSE, wing, tip, NOSE, KEEL, fold];
}

/** A paper plane, one metre long, that flies along x. Every fold has a sharp edge. */
export function planeShape() {
  const corners = [...half(-1), ...half(1)].map((corner) => new THREE.Vector3(...corner));
  const shape = new THREE.BufferGeometry().setFromPoints(corners);
  shape.computeVertexNormals();
  return shape;
}
