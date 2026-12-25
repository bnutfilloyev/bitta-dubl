import * as THREE from 'three';
import { expect, test } from 'vitest';
import {
  cameraKeyToRow,
  fromBlender,
  placeOnRing,
  RING_RADIUS,
  rowToPose,
  SEATS,
} from '../../src/engine/ring';
import type { CameraKey } from '../../src/engine/types';

const key: CameraKey = { t: 0, pos: [-7.4, -4.6, 2.3], look: [1.5, 6, 1.6], fov: 40 };

function poseOf(row: number[]) {
  const pose = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 0 };
  rowToPose(row, pose);
  return pose;
}

test('the middle of a set lands on the ring', () => {
  for (let seat = 0; seat < SEATS; seat++) {
    const row = cameraKeyToRow({ ...key, pos: [0, 0, 0] }, 0, seat);
    const seatOnRing = new THREE.Object3D();
    placeOnRing(seatOnRing, seat);
    expect(poseOf(row).position.distanceTo(seatOnRing.position)).toBeLessThan(1e-9);
    expect(seatOnRing.position.length()).toBeCloseTo(RING_RADIUS);
  }
});

test('a camera key stays at the same place of its set on every seat', () => {
  for (let seat = 0; seat < SEATS; seat++) {
    const set = new THREE.Object3D();
    placeOnRing(set, seat);
    set.updateMatrixWorld();
    const row = cameraKeyToRow(key, 3, seat);
    const camera = set.localToWorld(fromBlender(key.pos));
    const target = set.localToWorld(fromBlender(key.look));
    const pose = poseOf(row);
    expect(pose.position.distanceTo(camera)).toBeLessThan(1e-9);
    expect(pose.target.distanceTo(target)).toBeLessThan(1e-9);
    expect([row[0], pose.fov]).toEqual([3, 40]);
  }
});

test('halfway between two seats the camera is still on the rail', () => {
  const [from, to] = [2, 3].map((seat) => cameraKeyToRow({ ...key, pos: [0, 0, 1.7] }, 0, seat));
  const { position } = poseOf(from.map((value, column) => (value + to[column]) / 2));
  expect(Math.hypot(position.x, position.z)).toBeCloseTo(RING_RADIUS);
});

test('the inside of a set points away from the centre of the ring', () => {
  const set = new THREE.Object3D();
  placeOnRing(set, 4);
  set.updateMatrixWorld();
  expect(set.localToWorld(fromBlender([0, 5, 0])).length()).toBeCloseTo(RING_RADIUS + 5);
});
