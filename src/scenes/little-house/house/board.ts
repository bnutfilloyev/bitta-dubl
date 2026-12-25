import * as THREE from 'three';
import { clamp, smoothstep } from '../../../engine/math';
import type { BoardPlan, Place } from '../layout';
import { FLIGHT, isDoor, LEAVES_AT } from './building';

/** Moments of the flight, 0..1: the push to the seat, the end of the arc, the touch, at rest. */
const PUSH_STARTS = 0.76;
const ARC_ENDS = 0.86;
const TOUCHES = 0.89;
const RESTS = 0.97;

/** How far from its seat a board waits for the push, in metres. */
const PUSH = 0.085;
/** When it touches it springs back by this share of the push and shakes by this angle. */
const SPRING = 0.13;
const SHAKE = 0.01155;
/** From the middle of a door leaf to its hinge, in metres. */
const HINGE = 0.052;

const UP = new THREE.Vector3(0, 1, 0);
const TO_THE_LENS = new THREE.Vector3(0, 0, 1);

/** One of `count` even steps in -1..1, so that neighbours do not fly alike. */
const vary = (index: number, count: number) => (index % count) / ((count - 1) / 2) - 1;

/** A board on its way from the stack to its seat in the house. */
export class Board {
  /** when it comes to rest in its seat, as a place in the scene */
  readonly settlesAt: number;
  private readonly leavesAt: number;
  /** height of the arc, shift towards the lens and roll at its top, in metres and radians */
  private readonly arc: number;
  private readonly sway: number;
  private readonly roll: number;
  /** -1 = left leaf of the door, 1 = right leaf, 0 = no door */
  private readonly hingeSide: number = 0;
  private readonly turn = new THREE.Quaternion();
  private readonly hinge = new THREE.Vector3();

  constructor(
    readonly plan: BoardPlan,
    index: number,
  ) {
    const { stacked, built } = plan;
    this.leavesAt = LEAVES_AT[index];
    this.settlesAt = this.leavesAt + FLIGHT * RESTS;
    const distance = stacked.position.distanceTo(built.position);
    this.arc = (0.13 + 0.17 * distance) * (1 + 0.22 * vary(index * 7, 5));
    this.sway = 0.085 * vary(index * 3, 5);
    this.roll = 0.16 * vary(index * 4, 7);
    if (isDoor(index)) this.hingeSide = isDoor(index + 1) ? -1 : 1;
  }

  /** 0..1, how far the board has come at a place in the scene. */
  progressAt(t: number) {
    return clamp((t - this.leavesAt) / FLIGHT);
  }

  /** `doorAngle` is in radians, 0 = shut. */
  placeAt(progress: number, doorAngle: number, { position, rotation }: Place) {
    const { stacked, built, approach } = this.plan;
    const height = Math.sin(Math.PI * Math.min(progress / ARC_ENDS, 1));
    const knock = clamp((progress - TOUCHES) / (1 - TOUCHES));

    position
      .lerpVectors(stacked.position, built.position, smoothstep(0, 0.84, progress))
      .addScaledVector(approach, PUSH * offSeat(progress, knock));
    position.y += this.arc * height ** 1.3;
    position.z += this.sway * height * height;

    const shake = SHAKE * Math.sin(2 * Math.PI * knock) * (1 - knock);
    rotation
      .slerpQuaternions(stacked.rotation, built.rotation, smoothstep(0.08, 0.74, progress))
      .premultiply(this.turn.setFromAxisAngle(TO_THE_LENS, shake + this.roll * height * height));
    if (this.hingeSide) this.openDoor(position, rotation, this.hingeSide * doorAngle);
  }

  private openDoor(position: THREE.Vector3, rotation: THREE.Quaternion, angle: number) {
    const { hinge, turn } = this;
    turn.setFromAxisAngle(UP, angle);
    hinge.set(this.hingeSide * HINGE, 0, 0).applyQuaternion(rotation);
    position.add(hinge);
    position.sub(hinge.applyQuaternion(turn));
    rotation.premultiply(turn);
  }
}

/** 1 = one push away from the seat, 0 = in it. */
function offSeat(progress: number, knock: number) {
  const pushed = clamp((progress - PUSH_STARTS) / (TOUCHES - PUSH_STARTS));
  const spring = SPRING * Math.sin(Math.PI * knock) * (1 - knock);
  return (1 - pushed * pushed) * smoothstep(0, 0.3, progress) + spring;
}
