import * as THREE from 'three';
import type { Vec3 } from '../../../engine/types';
import { Arm } from './arm';
import type { Pose, Turn } from './poses';
import { pinned } from './turns';

/** The rest pose in Blender axes. The arm is the left one, the right one is its mirror image. */
export interface Joints {
  hip: Vec3;
  chest: Vec3;
  neck: Vec3;
  shoulder: Vec3;
  elbow: Vec3;
  wrist: Vec3;
  knuckles: Vec3;
}

/**
 * As points.bin counts them: a root that never moves, hip, chest, head, then upper arm, forearm,
 * hand and fingers of the left and of the right side.
 */
const BONES = 12;
export const HEAD_BONE = 3;

/** Blender axes (z up) to three.js axes (y up). */
const TO_THREE = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
const TO_BLENDER = TO_THREE.clone().transpose();

/** Turns a pose into one matrix per bone, for points that are given in the rest pose. */
export class Skeleton {
  /** in three.js axes, relative to the place where the giant stands */
  readonly bones = Array.from({ length: BONES }, () => new THREE.Matrix4());
  private readonly hip: THREE.Vector3;
  private readonly chest: THREE.Vector3;
  private readonly neck: THREE.Vector3;
  private readonly leftArm: Arm;
  private readonly rightArm: Arm;

  constructor(joints: Joints) {
    this.hip = new THREE.Vector3(...joints.hip);
    this.chest = new THREE.Vector3(...joints.chest);
    this.neck = new THREE.Vector3(...joints.neck);
    this.leftArm = armOf(joints, 1);
    this.rightArm = armOf(joints, -1);
  }

  take(pose: Pose) {
    const hipTurn = turnOf(pose.hip);
    const hip = pinned(hipTurn, this.hip, this.hip);
    const chestTurn = hipTurn.clone().multiply(turnOf(pose.chest));
    const chest = pinned(chestTurn, this.chest, this.chest.clone().applyMatrix4(hip));
    const headTurn = chestTurn.clone().multiply(turnOf(pose.head));
    const head = pinned(headTurn, this.neck, this.neck.clone().applyMatrix4(chest));
    const moving = [
      hip,
      chest,
      head,
      ...this.leftArm.bones(chest, pose.left),
      ...this.rightArm.bones(chest, pose.right),
    ];
    moving.forEach((bone, i) =>
      this.bones[i + 1].multiplyMatrices(TO_THREE, bone).multiply(TO_BLENDER),
    );
  }
}

function armOf({ shoulder, elbow, wrist, knuckles }: Joints, side: 1 | -1) {
  const joint = ([x, y, z]: Vec3) => new THREE.Vector3(x * side, y, z);
  return new Arm({
    shoulder: joint(shoulder),
    elbow: joint(elbow),
    wrist: joint(wrist),
    knuckles: joint(knuckles),
  });
}

function turnOf(turn: Turn) {
  const [pitch, yaw, roll] = turn.map(THREE.MathUtils.degToRad);
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, roll, yaw, 'ZXY'));
}
