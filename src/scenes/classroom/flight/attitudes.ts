import * as THREE from 'three';
import { clamp } from '../../../engine/math';
import type { Moment } from '../moment';
import { banked } from './banked';
import type { FlightPath } from './flight-path';

/** One drawing at one moment of its flight. */
export interface FlightMoment extends Moment {
  path: FlightPath;
  position: THREE.Vector3;
  /** how it is turned on the board */
  onBoard: THREE.Quaternion;
  /** t since it left the board */
  age: number;
  /** 0 = still on the board, 1 = in the air */
  airborne: number;
  /** 0..1, how far it has crumbled away */
  crumbled: number;
  /** 0..1, it sits and holds still */
  perched: number;
  scale: number;
  /** keeps the drawings from swaying in step */
  phase: number;
}

/** How a drawing is turned on its flight. */
export type Attitude = (flight: FlightMoment) => THREE.Quaternion;

/** While it leaves the board, a drawing turns from the way it is painted to the way it flies. */
const turnFromBoard = ({ onBoard, airborne }: FlightMoment, inTheAir: THREE.Quaternion) =>
  new THREE.Quaternion().slerpQuaternions(onBoard, inTheAir, airborne);

/**
 * Where a drawing is heading, seen over the time from `t - span` to `t + span`. With a long span
 * it turns lazily instead of snapping round.
 */
function headingOf({ path, t }: FlightMoment, span: number) {
  const behind = path.placeAt(t - span);
  const ahead = path.placeAt(t + span);
  const direction = ahead.clone().sub(behind);
  const distance = Math.max(direction.length(), 1e-4);
  if (distance > 1e-4) direction.divideScalar(distance);
  // it sits, or it has not left the board yet
  else direction.set(1, 0, 0);
  return { behind, ahead, direction, distance };
}

/** Sways, but always looks at the camera. `nod` tips it forwards, in radians. */
export const facingCamera =
  (nod: number): Attitude =>
  ({ position, eye, age, airborne, phase, time }) => {
    const toEye = eye.clone().sub(position).normalize();
    const pitch = nod - Math.asin(clamp(toEye.y, -0.9, 0.9)) + 0.05 * Math.sin(time * 0.5 + phase);
    const yaw =
      Math.atan2(toEye.x, toEye.z) + 0.3 * Math.sin(age * 14) + 0.08 * Math.sin(time * 0.7 + phase);
    const roll = 0.14 * Math.sin(age * 17 + time * 0.4);
    return new THREE.Quaternion().setFromEuler(
      new THREE.Euler(airborne * pitch, airborne * yaw, airborne * roll, 'YXZ'),
    );
  };

/** Rolls from side to side in the air. A bird that sits holds still. */
const flutterOf = ({ time, phase, age, perched }: FlightMoment) =>
  (0.16 * Math.sin(time * 0.9 + phase) + 0.3 * Math.sin(age * 21 + phase)) * (1 - perched);

const climbOf = (direction: THREE.Vector3) => clamp(direction.y * 0.55, -0.42, 0.42);

/** Horizontal, from the camera to the drawing. */
const awayFromEye = ({ position, eye }: FlightMoment) =>
  position.clone().sub(eye).setY(0).normalize();

/** Flies to the right and shows its profile, so that nobody ever sees it edge-on. */
export const birdInProfile =
  (span: number): Attitude =>
  (flight) => {
    const { cameraRight, perched } = flight;
    const { direction } = headingOf(flight, span);
    const away = awayFromEye(flight);
    const climb = climbOf(direction) * (1 - perched);
    const depth = clamp(direction.dot(away), -0.4, 0.4) * (1 - perched);
    const heading = cameraRight.clone().multiplyScalar(0.9).addScaledVector(away, depth);
    heading.y += climb;
    return turnFromBoard(flight, banked(heading.normalize(), flutterOf(flight)));
  };

/** Flies to the left and towards the camera, and shows its folds from above. */
export const planeInProfile =
  (span: number): Attitude =>
  (flight) => {
    const { direction } = headingOf(flight, span);
    const heading = flight.cameraRight
      .clone()
      .multiplyScalar(-0.9)
      .addScaledVector(awayFromEye(flight), -0.45);
    heading.y += climbOf(direction);
    const bank = 0.75 * flight.airborne + flutterOf(flight);
    return turnFromBoard(flight, banked(heading.normalize(), bank));
  };

/** Follows its path, but turns its painted side to the camera and rolls a little. */
export const rocketAttitude: Attitude = (flight) => {
  const { position, eye, age, time } = flight;
  const { direction: nose } = headingOf(flight, 0.009);
  const side = eye.clone().sub(position).normalize();
  nose.addScaledVector(side, -0.6 * nose.dot(side)).normalize();
  side.addScaledVector(nose, -side.dot(nose)).normalize();
  const above = new THREE.Vector3().crossVectors(side, nose);
  const roll = 0.35 * Math.sin(age * 23) + 0.06 * Math.sin(time * 1.2);
  const inTheAir = new THREE.Quaternion()
    .setFromRotationMatrix(new THREE.Matrix4().makeBasis(nose, above, side))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), roll));
  return turnFromBoard(flight, inTheAir);
};

/** Rides along its path without climbing much, and leans into the bends. */
export const bicycleAttitude: Attitude = (flight) => {
  const { position, eye } = flight;
  const { behind, ahead, direction, distance } = headingOf(flight, 0.026);
  const away = position.clone().sub(eye).normalize();
  direction.addScaledVector(away, -0.78 * direction.dot(away));
  // when it comes straight at the camera, it still shows some of its side
  direction.x += 0.6 * (1 - Math.min(1, direction.length()));
  direction.normalize();
  direction.y *= 0.35;
  direction.normalize();

  const arriving = position.clone().sub(behind);
  const leaving = ahead.sub(position);
  const bend = (arriving.z * leaving.x - arriving.x * leaving.z) / (distance * distance);
  return turnFromBoard(flight, banked(direction, clamp(bend * 5, -0.8, 0.8) * 0.8));
};
