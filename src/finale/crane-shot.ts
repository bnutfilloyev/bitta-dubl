import * as THREE from 'three';
import type { Engine } from '../engine/engine';
import { KeyframeTrack } from '../engine/keyframe-track';
import { lerp, plateau, smoothstep } from '../engine/math';
import type { PictureShift } from '../engine/types';
import { CUES } from './cues';

const { PI } = Math;
const FULL_TURN = PI * 2;

/** The short way round from one angle to another. */
const shortestTurn = (from: number, to: number) => {
  const turn = (to - from) % FULL_TURN;
  if (turn > PI) return turn - FULL_TURN;
  if (turn < -PI) return turn + FULL_TURN;
  return turn;
};

/** The camera move of the last shot: from the last set to the chair, round it, and up. */
export class CraneShot {
  private startRow?: readonly number[];
  private track!: KeyframeTrack;
  private readonly row: number[] = [];
  private readonly forward = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly up = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();

  constructor(private readonly chairAngle: number) {}

  /** Takes over from the camera of the last set. */
  startFrom(lastRow: readonly number[]) {
    if (lastRow === this.startRow) return;
    this.startRow = lastRow;
    this.track = this.buildTrack(lastRow);
  }

  /** Puts the camera in place and returns its field of view. */
  pose({ rig, time, quality }: Engine, t: number) {
    const { camera, pointer } = rig;
    const [, angle, radius, height, keyedYaw, keyedPitch, fov, roll] = this.track.sample(
      t,
      this.row,
    );
    // an upright screen needs more distance to fit the whole reel
    const y = camera.aspect < 1 ? height * lerp(1, 1.18, smoothstep(0.8, 1, t)) : height;
    camera.position.set(radius * Math.sin(angle), y, -radius * Math.cos(angle));

    let { yaw, pitch } = this.aim(camera.position, t);
    if (t < CUES.chairSeen[1]) {
      // the camera first pans freely over the dark stage, then the chair catches its eye
      const caught = smoothstep(...CUES.chairSeen, t);
      yaw = keyedYaw + shortestTurn(keyedYaw, yaw) * caught;
      pitch = lerp(keyedPitch, pitch, caught);
    }
    this.point(yaw, pitch);
    camera.quaternion.setFromRotationMatrix(this.basis);
    const sway = quality.reducedMotion
      ? 0
      : 0.3 * Math.sin(time * 0.04) * smoothstep(...CUES.sway, t);
    camera.rotateZ(-roll - sway);

    if (!quality.reducedMotion) {
      const reach = lerp(0.05, 0.5, smoothstep(...CUES.pointerReach, t));
      const breath = Math.sin(time * 0.7) * 0.005;
      camera.position
        .addScaledVector(this.right, pointer.x * reach)
        .addScaledVector(this.up, -pointer.y * reach * 0.5 + breath);
    }
    return fov;
  }

  /** Leaves room for the last title: beside the reel on wide screens, under it on tall ones. */
  shift(aspect: number, titles: number, t: number): PictureShift {
    const reel = smoothstep(...CUES.overhead, t);
    const subtitle = 0.17 * plateau(t, 0.545, 0.6, 0.72, 0.78);
    if (aspect < 1) return [0, 0.13 * reel + subtitle];
    return [-(0.195 + 0.09 * titles) * reel * Math.min(1, (aspect - 0.9) / 0.6), subtitle];
  }

  /** Looks at the chair, then past its back at the sets, then straight down. */
  private aim(eye: THREE.Vector3, t: number) {
    const past = smoothstep(...CUES.setsSeen, t);
    const down = smoothstep(...CUES.lookDown, t);
    const reach = 30 * past * (1 - down);
    const x = Math.sin(this.chairAngle) * reach - eye.x;
    const y = lerp(lerp(0.98, 3.1, past), 0, down) - eye.y;
    const z = -Math.cos(this.chairAngle) * reach - eye.z;
    const pitch = Math.atan2(y, Math.max(Math.hypot(x, z), 1e-4));
    // straight above the chair the direction to it says nothing about the yaw
    return { yaw: t > CUES.craneStarts ? this.chairAngle : Math.atan2(x, -z), pitch };
  }

  private point(yaw: number, pitch: number) {
    const [cosPitch, sinPitch] = [Math.cos(pitch), Math.sin(pitch)];
    const [cosYaw, sinYaw] = [Math.cos(yaw), Math.sin(yaw)];
    this.forward.set(cosPitch * sinYaw, sinPitch, -cosPitch * cosYaw);
    this.up.set(-sinPitch * sinYaw, cosPitch, sinPitch * cosYaw);
    this.right.crossVectors(this.forward, this.up);
    this.basis.makeBasis(this.right, this.up, this.forward.negate());
  }

  /** Columns: t, angle, radius, height, yaw, pitch, fov, roll. Yaw 0 looks along -z. */
  private buildTrack(lastRow: readonly number[]) {
    const chair = this.chairAngle;
    const behind = chair + PI;
    const [, angle, radius, height, lookAngle, lookRadius, lookHeight, lastFov] = lastRow;
    const from = angle - FULL_TURN * Math.round((angle - chair) / FULL_TURN);
    const x = lookRadius * Math.sin(lookAngle) - radius * Math.sin(from);
    const z = -lookRadius * Math.cos(lookAngle) + radius * Math.cos(from);
    const yaw = Math.atan2(x, -z);
    const pitch = Math.atan2(lookHeight - height, Math.hypot(x, z));
    return new KeyframeTrack([
      [0, from, radius, height, yaw, pitch, lastFov, 0],
      [0.075, lerp(from, chair, 0.5), 33.4, 2.0, yaw + 1.35, -0.02, 44, 0],
      [0.15, chair, 32.4, 1.8, behind, -0.012, 40, 0],
      [0.4, chair, 4.1, 1.22, behind, 0, 34, 0],
      [0.455, chair + 0.1, 3.1, 1.2, 0, 0, 34, 0],
      [0.55, behind - 0.05, 3.3, 1.58, 0, 0, 34, 0],
      [0.62, behind, 5.0, 1.62, 0, 0, 27, 0],
      [CUES.craneStarts, behind, 5.7, 1.66, 0, 0, 25, 0],
      [0.8, behind, 15, 17, 0, 0, 48, 0],
      [0.9, behind, 9, 90, 0, 0, 50, 0.1],
      [1, behind, 0.01, 124, 0, 0, 50, 0.5],
    ]);
  }
}
