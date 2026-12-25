import * as THREE from 'three';
import type { ArmPose } from './poses';
import { facing, perpendicular, pinned } from './turns';

/** The joints of one arm in the rest pose. */
export interface ArmJoints {
  shoulder: THREE.Vector3;
  elbow: THREE.Vector3;
  wrist: THREE.Vector3;
  knuckles: THREE.Vector3;
}

/** An arm that is stretched out to its full length jerks at the elbow. */
const LONGEST_REACH = 0.995;

/** The forearm turns with the palm a little more than with the elbow, which counts 1. */
const PALM_WEIGHT = 1.1;

/** Where he looks in the rest pose. */
const FRONT = new THREE.Vector3(0, -1, 0);

/** Finds the bones of an arm from the place of the wrist. */
export class Arm {
  private readonly upperLength: number;
  private readonly forearmLength: number;
  /** turns each bone of the rest pose onto the x axis */
  private readonly fromRest: Record<'upper' | 'forearm' | 'hand', THREE.Matrix4>;

  constructor(private readonly rest: ArmJoints) {
    const { shoulder, elbow, wrist, knuckles } = rest;
    this.upperLength = shoulder.distanceTo(elbow);
    this.forearmLength = elbow.distanceTo(wrist);
    const ontoAxis = (from: THREE.Vector3, to: THREE.Vector3) =>
      facing(to.clone().sub(from), FRONT).transpose();
    this.fromRest = {
      upper: ontoAxis(shoulder, elbow),
      forearm: ontoAxis(elbow, wrist),
      hand: ontoAxis(wrist, knuckles),
    };
  }

  /** Upper arm, forearm, hand and fingers, from rest to pose. */
  bones(chest: THREE.Matrix4, pose: ArmPose) {
    const { rest, fromRest } = this;
    const shoulder = rest.shoulder.clone().applyMatrix4(chest);
    const { elbow, wrist, inwards } = this.bend(shoulder, pose);

    const upperTurn = facing(elbow.clone().sub(shoulder), inwards).multiply(fromRest.upper);

    const along = wrist.clone().sub(elbow).normalize();
    const palm = new THREE.Vector3(...pose.palm);
    const forearmSide = perpendicular(inwards, along).addScaledVector(
      perpendicular(palm, along),
      PALM_WEIGHT,
    );
    const forearmTurn = facing(along, forearmSide).multiply(fromRest.forearm);

    const fingers = new THREE.Vector3(...pose.fingers).normalize();
    const handTurn = facing(fingers, palm).multiply(fromRest.hand);
    const hand = pinned(handTurn, rest.wrist, wrist);

    const knuckleAxis = new THREE.Vector3().crossVectors(fingers, perpendicular(palm, fingers));
    const curl = new THREE.Matrix4().makeRotationAxis(
      knuckleAxis,
      THREE.MathUtils.degToRad(pose.curl),
    );
    const knuckles = rest.knuckles.clone().applyMatrix4(hand);
    return [
      pinned(upperTurn, rest.shoulder, shoulder),
      pinned(forearmTurn, rest.elbow, elbow),
      hand,
      pinned(curl.multiply(handTurn), rest.knuckles, knuckles),
    ];
  }

  /** The two bones and the way to the wrist form a triangle whose three sides are known. */
  private bend(shoulder: THREE.Vector3, pose: ArmPose) {
    const { upperLength, forearmLength } = this;
    const toWrist = new THREE.Vector3(...pose.wrist).sub(shoulder);
    const longest = (upperLength + forearmLength) * LONGEST_REACH;
    const distance = Math.min(toWrist.length(), longest);
    toWrist.normalize();

    const along = (upperLength ** 2 - forearmLength ** 2 + distance ** 2) / (2 * distance);
    const height = Math.sqrt(upperLength ** 2 - along ** 2);
    const outwards = perpendicular(new THREE.Vector3(...pose.elbow), toWrist);
    return {
      wrist: shoulder.clone().addScaledVector(toWrist, distance),
      elbow: shoulder.clone().addScaledVector(toWrist, along).addScaledVector(outwards, height),
      inwards: outwards.negate(),
    };
  }
}
