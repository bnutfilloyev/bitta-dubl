import * as THREE from 'three';
import type { SetNode } from '../../../engine/types';

/** A normal with a z below this looks away from the rail. */
const FACES_AWAY = -0.8;

/** What moves as one: the wheels of an arbor, a hand, the pendulum or the weights. */
export interface ClockPiece {
  /** where its wheels stand, in metres behind the rail */
  depths: number[];
  /** the arbor it turns on, across and up */
  center?: [x: number, y: number];
  /** turns per turn of the minute hand */
  rate?: number;
  /** goes with the pendulum */
  swings?: boolean;
  /** goes with the weights */
  sinks?: boolean;
}

/**
 * Several pieces share one baked part to save textures. This cuts them apart and gives each one
 * its own mesh, with the origin on its arbor.
 */
export function cutPart({ mesh, position }: SetNode, pieces: ClockPiece[]) {
  const partToSet = new THREE.Matrix4().setPosition(position).multiply(mesh.matrix);
  const part = withFloats(mesh.geometry).applyMatrix4(partToSet);
  return sortByDepth(part, pieces).map((corners, i) => {
    const { depths, center: [x, y] = [0, 0] } = pieces[i];
    const piece = new THREE.Mesh(
      copyTriangles(part, corners).translate(-x, -y, depths[0]),
      mesh.material,
    );
    piece.position.set(x, y, -depths[0]);
    return piece;
  });
}

/** The baked files store small integers, which would round every place after a move. */
function withFloats({ attributes, index }: THREE.BufferGeometry) {
  const copy = new THREE.BufferGeometry().setIndex(index);
  for (const [name, attribute] of Object.entries(attributes)) {
    const { count, itemSize } = attribute;
    const values = new Float32Array(count * itemSize);
    for (let i = 0; i < values.length; i++) {
      values[i] = attribute.getComponent(Math.floor(i / itemSize), i % itemSize);
    }
    copy.setAttribute(name, new THREE.BufferAttribute(values, itemSize));
  }
  return copy;
}

/** Gives each triangle to the piece at the nearest depth. Returns the corners for each piece. */
function sortByDepth(part: THREE.BufferGeometry, pieces: ClockPiece[]) {
  const { position, normal } = part.attributes;
  const planes = pieces.flatMap(({ depths }, piece) => depths.map((depth) => ({ depth, piece })));
  const sorted = pieces.map((): number[] => []);
  const corners = part.index!.array;
  for (let i = 0; i < corners.length; i += 3) {
    const a = corners[i];
    const b = corners[i + 1];
    const c = corners[i + 2];
    // the pieces turn about the view axis only, so nobody ever sees their backs
    if ((normal.getZ(a) + normal.getZ(b) + normal.getZ(c)) / 3 < FACES_AWAY) continue;
    const depth = -(position.getZ(a) + position.getZ(b) + position.getZ(c)) / 3;
    let nearest = planes[0];
    for (const plane of planes) {
      if (Math.abs(plane.depth - depth) < Math.abs(nearest.depth - depth)) nearest = plane;
    }
    sorted[nearest.piece].push(a, b, c);
  }
  return sorted;
}

/** Some triangles of a part, with only the vertices they need. */
function copyTriangles(part: THREE.BufferGeometry, corners: number[]) {
  // a plain table: a Map with an entry per vertex would hold up the film while the set arrives
  const newIndex = new Int32Array(part.attributes.position.count).fill(-1);
  const vertices: number[] = [];
  const index = corners.map((corner) => {
    if (newIndex[corner] < 0) newIndex[corner] = vertices.push(corner) - 1;
    return newIndex[corner];
  });
  const copy = new THREE.BufferGeometry().setIndex(index);
  for (const [name, { array, itemSize }] of Object.entries(part.attributes)) {
    const values = new Float32Array(vertices.length * itemSize);
    for (let i = 0; i < values.length; i++) {
      values[i] = array[vertices[Math.floor(i / itemSize)] * itemSize + (i % itemSize)];
    }
    copy.setAttribute(name, new THREE.BufferAttribute(values, itemSize));
  }
  return copy;
}
