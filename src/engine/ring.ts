import * as THREE from 'three';
import type { CameraKey, Vec3 } from './types';

/** Distance from the centre of the stage to the middle of a set, in metres. */
export const RING_RADIUS = 36;

/** Places on the ring. The baked piece of rail covers one twelfth of the circle. */
export const SEATS = 12;

export const seatAngle = (seat: number) => (seat / SEATS) * Math.PI * 2;

/** Where the camera enters and leaves most sets, so that one move leads to the next. */
export const ARRIVAL: CameraKey = { t: 0, pos: [-7.4, -4.6, 2.3], look: [-1.5, 6, 1.6], fov: 40 };
export const DEPARTURE: CameraKey = { t: 1, pos: [5.6, -2.6, 2.1], look: [6.4, 7, 1.5], fov: 42 };

/** Blender axes (z up) to three.js axes (y up). */
export const fromBlender = ([x, y, z]: Vec3) => new THREE.Vector3(x, z, -y);

/** Puts an object on the ring so that its -z points away from the centre. */
export function placeOnRing(object: THREE.Object3D, seat: number) {
  const angle = seatAngle(seat);
  object.position.set(RING_RADIUS * Math.sin(angle), 0, -RING_RADIUS * Math.cos(angle));
  object.rotation.y = -angle;
}

/** Angle, radius and height around the centre of the stage. */
type Cylindrical = [angle: number, radius: number, height: number];

const fromCylindrical = (target: THREE.Vector3, angle: number, radius: number, height: number) =>
  target.set(radius * Math.sin(angle), height, -radius * Math.cos(angle));

function toCylindrical([x, y, z]: Vec3, seat: number): Cylindrical {
  const depth = RING_RADIUS + y;
  return [seatAngle(seat) + Math.atan2(x, depth), Math.hypot(x, depth), z];
}

export interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

/**
 * A camera key as a row for KeyframeTrack: position, camera (cylindrical), look-at point
 * (cylindrical), fov. In these coordinates the dolly bends around the ring instead of
 * cutting across it.
 */
export function cameraKeyToRow(key: CameraKey, position: number, seat: number) {
  return [position, ...toCylindrical(key.pos, seat), ...toCylindrical(key.look, seat), key.fov];
}

/** Reads a row back into a pose. */
export function rowToPose(row: readonly number[], pose: CameraPose) {
  const [, angle, radius, height, lookAngle, lookRadius, lookHeight, fov] = row;
  fromCylindrical(pose.position, angle, radius, height);
  fromCylindrical(pose.target, lookAngle, lookRadius, lookHeight);
  pose.fov = fov;
}
