import type * as THREE from 'three';

/** For tree-sway.glsl, which needs points as seen from the foot of the trunk. */
export const treeSpace = ({ matrix }: THREE.Object3D) => ({
  uMeshToTree: { value: matrix },
  uTreeToMesh: { value: matrix.clone().invert() },
});
