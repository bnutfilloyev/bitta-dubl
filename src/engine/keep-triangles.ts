import * as THREE from 'three';

/** Removes triangles from a baked part. `keep` gets the three corners in the space of its node. */
export function keepTriangles(
  { geometry, matrix }: THREE.Mesh,
  keep: (corners: THREE.Vector3[]) => boolean,
) {
  const { position } = geometry.attributes;
  const index = geometry.index!;
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const vertices = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    corners.forEach((corner, side) =>
      corner.fromBufferAttribute(position, vertices[side]).applyMatrix4(matrix),
    );
    if (keep(corners)) kept.push(...vertices);
  }
  geometry.setIndex(kept);
}
