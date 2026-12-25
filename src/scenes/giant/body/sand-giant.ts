import * as THREE from 'three';
import { plateau } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import type { Ground } from '../ground/ground';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { Eyes } from './eyes';
import { leanAt, poseAt } from './gestures';
import { readPoints } from './points-file';
import { LAYERS, SandLayer } from './sand-layer';
import { HEAD_BONE, Skeleton } from './skeleton';

/** A sculpture of 70,000 points on a small skeleton. The shaders let every point fly in and out. */
export class SandGiant extends THREE.Group {
  private readonly skeleton: Skeleton;
  private readonly sand: SandLayer[];
  private readonly eyes: Eyes;
  private readonly uniforms;

  constructor(context: SceneContext, file: ArrayBuffer, ground: Ground, shared: SharedUniforms) {
    super();
    const { particles } = context.quality;
    const { count, joints, eye, attributes } = readPoints(file);
    this.skeleton = new Skeleton(joints);
    this.uniforms = {
      ...shared,
      ...ground.uniforms,
      uBones: { value: this.skeleton.bones },
      uGrainSize: { value: Math.min(1.7, 1 / Math.sqrt(particles)) },
      uLeaning: { value: 0 },
      uEyeGlow: { value: 0 },
      uPour: { value: 0 },
    };
    this.sand = LAYERS.map(
      (layer) => new SandLayer(layer, attributes, count * particles, this.uniforms),
    );
    this.eyes = new Eyes(context, eye);
    this.add(...this.sand, this.eyes);
  }

  update(moment: Moment) {
    const { t, time, gathered, eroded, eyes, airLevel } = moment;
    this.skeleton.take(poseAt(t, time));
    this.uniforms.uLeaning.value = leanAt(t);
    this.uniforms.uEyeGlow.value = eyes * (0.88 + 0.12 * Math.sin(time * 2.1));
    this.uniforms.uPour.value = pourAt(t);
    this.eyes.update(moment, this.skeleton.bones[HEAD_BONE]);

    const isThere = airLevel > 0.01 && eroded < 1;
    for (const layer of this.sand) {
      layer.visible = isThere && (layer.startsOnGround || gathered > 0.02);
    }
  }
}

/** Sand pours off him when he straightens up and, more of it, when he bends down. */
const pourAt = (t: number) =>
  Math.max(0.55 * plateau(t, 0.42, 0.52, 0.58, 0.66), plateau(t, 0.6, 0.68, 0.76, 0.84));
