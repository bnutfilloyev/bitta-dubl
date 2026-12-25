import * as THREE from 'three';
import { keepTriangles } from '../../engine/keep-triangles';
import type { SetNode } from '../../engine/types';

/** Distance of the painted wall, and the height where it goes over to another texture. */
const WALL_Z = -8;
const SEAM_HEIGHT = 3.54;
/** The two halves overlap by this much, in metres. */
const OVERLAP = 0.004;

/** Repairs of the baked wall that show only in the dark of this scene. */
export function repairBackWall({ mesh }: SetNode) {
  // against the dark, both read as thin bright lines
  keepTriangles(mesh, (corners) => !corners.every(isOnPipe) && !corners.every(isOnTopOfWall));
  closeSeam(mesh);
}

/** The pipe that carries the cloth with the city. */
const isOnPipe = ({ y, z }: THREE.Vector3) => y >= 4.02 && z <= -9.6;

const isOnTopOfWall = ({ y, z }: THREE.Vector3) => y >= 4.19 && Math.abs(z - WALL_Z) <= 0.05;

const isOnSeam = ({ y, z }: THREE.Vector3) =>
  Math.abs(y - SEAM_HEIGHT) < 0.003 && Math.abs(z - WALL_Z) < 0.08;

/** The dark behind the wall shines through a hairline crack between its halves. */
function closeSeam({ geometry, matrix }: SetNode['mesh']) {
  const { position } = geometry.attributes;
  const toMesh = matrix.clone().invert();
  const vertex = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i).applyMatrix4(matrix);
    if (!isOnSeam(vertex)) continue;
    vertex.y -= OVERLAP;
    position.setXYZ(i, ...vertex.applyMatrix4(toMesh).toArray());
  }
}
