import * as THREE from 'three';
import type { SetNode } from '../../../engine/types';
import type { Chair } from '../layout';

/** Beyond this the canvas is wrapped around a post. 0 is the middle of the cloth, 1 its edge. */
const HEM = 0.87;

/**
 * Gives the nine baked canvas backs a coordinate on their cloth, so that a shader can move them and
 * print on them. `aCloth` is -1..1 across, 0..1 up and the number of the chair.
 */
export function measureCloth({ mesh }: SetNode, chairs: Chair[]) {
  const { geometry } = mesh;
  const { position } = geometry.attributes;
  // floats in the space of the set: the packed positions of the file cannot be moved by millimetres
  const places = new Float32Array(position.count * 3);
  const cloth = new Float32Array(position.count * 3);
  const point = new THREE.Vector3();
  const fromCenter = new THREE.Vector3();
  mesh.updateMatrix();
  for (let i = 0; i < position.count; i++) {
    point
      .fromBufferAttribute(position, i)
      .applyMatrix4(mesh.matrix)
      .toArray(places, i * 3);
    const chair = nearestChair(point, chairs);
    const { center, right, width, height } = chairs[chair].back;
    fromCenter.subVectors(point, center);
    const across = fromCenter.dot(right) / (width / 2);
    const up = fromCenter.y / height + 0.5;
    cloth.set([across, up, chair], i * 3);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(places, 3));
  geometry.setAttribute('aCloth', new THREE.BufferAttribute(cloth, 3));
  geometry.computeBoundingSphere();
  mesh.position.set(0, 0, 0);
  mesh.quaternion.identity();
  mesh.scale.set(1, 1, 1);
}

function nearestChair(point: THREE.Vector3, chairs: Chair[]) {
  let nearest = 0;
  let shortest = Infinity;
  chairs.forEach(({ back }, i) => {
    const distance = back.center.distanceToSquared(point);
    if (distance >= shortest) return;
    shortest = distance;
    nearest = i;
  });
  return nearest;
}

/** The front of the canvas backs without the hems. `measureCloth` has to run first. */
export function printableSide({ mesh }: SetNode, chairs: Chair[]) {
  const { position, normal, aCloth } = mesh.geometry.attributes;
  const index = mesh.geometry.index!;
  const vertexNormal = new THREE.Vector3();
  const isPrintable = (vertex: number, { facing }: Chair['back']) => {
    vertexNormal.fromBufferAttribute(normal, vertex).normalize().setY(0);
    return Math.abs(aCloth.getX(vertex)) < HEM && vertexNormal.dot(facing) > 0.3;
  };
  const side: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const { back } = chairs[aCloth.getZ(corners[0])];
    if (corners.every((corner) => isPrintable(corner, back))) side.push(...corners);
  }
  return new THREE.BufferGeometry()
    .setAttribute('position', position)
    .setAttribute('aCloth', aCloth)
    .setIndex(side);
}
