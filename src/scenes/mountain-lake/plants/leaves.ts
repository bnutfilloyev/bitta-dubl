import * as THREE from 'three';
import { interleavedInstances } from '../../../effects/instances';
import type { Quality, SceneContext } from '../../../engine/types';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './leaves.frag.glsl?raw';
import vertexShader from './leaves.vert.glsl?raw';

/** Share of the leaves that hang on the tree. In the thinnest crown they are larger. */
const FOLIAGE: Record<Quality['tier'], { share: number; size: number }> = {
  high: { share: 1, size: 0.8 },
  mid: { share: 0.75, size: 0.8 },
  low: { share: 0.55, size: 1 },
};

/** One row of leaves.bin, 32-bit floats. */
const LEAF = { aPlace: 3, aDirection: 3, aTwist: 1, aSize: 1, aOpenness: 1, aSeed: 1 };

/** Half the outline of a poplar leaf from stalk to tip: across and along, in metres. */
const OUTLINE = [
  [0, 0.03],
  [0.0135, 0.0312],
  [0.0228, 0.0385],
  [0.0258, 0.049],
  [0.0222, 0.0615],
  [0.0135, 0.0765],
  [0.005, 0.0875],
  [0, 0.094],
];

/** Every leaf of the poplar trembles on its own stalk. */
export async function growLeaves(context: SceneContext, shared: SharedUniforms) {
  const { share, size } = FOLIAGE[context.quality.tier];
  const rows = new Float32Array(await context.loadBuffer('leaves.bin'));
  const geometry = interleavedInstances(leafShape(), rows, LEAF);
  geometry.instanceCount = Math.floor(geometry.attributes.aPlace.count * share);
  const leaves = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...shared, uTree: { value: context.anchors.tree }, uLeafSize: { value: size } },
      vertexShader,
      fragmentShader,
    }),
  );
  leaves.frustumCulled = false;
  return leaves;
}

/** A stalk and two halves that are folded along the middle. */
function leafShape() {
  const stalk = 0.0009;
  const positions = [-stalk, 0, 0, stalk, 0, 0, stalk, 0.031, 0, -stalk, 0.031, 0];
  const normals = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
  const triangles = [0, 1, 2, 0, 2, 3];
  for (const side of [-1, 1]) {
    const first = positions.length / 3;
    const middle = first + OUTLINE.length;
    for (const [across, along] of OUTLINE) positions.push(across * side, along, across * 0.3);
    positions.push(0, 0.055, 0);
    for (let i = first; i <= middle; i++) normals.push(-0.42 * side, 0, 0.91);
    for (let i = first; i < middle - 1; i++) triangles.push(middle, i, i + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(triangles);
  return geometry;
}
