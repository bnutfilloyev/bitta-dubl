import * as THREE from 'three';
import { clamp, lerp } from '../../../engine/math';
import { fromBlender } from '../../../engine/ring';
import type { Tube } from '../layout';
import type { SharedUniforms } from '../shared-uniforms';

/** Places below 0 are behind the glass. The tail of the river waits at this one until it leaves. */
export const BEHIND_GLASS = -0.2;
/** Its x there, so far to the left that the embers light the whole set. */
const LEFT_OF_SET = -9;

/** What the river shaders share. */
export type RiverUniforms = SharedUniforms & {
  uRiver: THREE.IUniform<THREE.Vector3[]>;
  /** the river reaches from tail to head, as places on its way */
  uTail: THREE.IUniform<number>;
  uHead: THREE.IUniform<number>;
  /** 0..1 inside the scene: scrolling carries everything along */
  uFilmTime: THREE.IUniform<number>;
};

/**
 * The way of the embers: out of the glass, over the desk, past the easel and out of the set.
 * Goes with `#include <studio_river>`. A place on it is 0..1.
 */
export class EmberPath {
  readonly start: THREE.Vector3;
  readonly points: THREE.Vector3[];
  private readonly curve: THREE.CatmullRomCurve3;

  constructor({ center }: Tube) {
    this.start = center.clone().add(new THREE.Vector3(0, 0.08, 0.1));
    // near EMBER_RIVER in blender/studio/live_light.py, where the glow on the room was baked
    this.points = [
      fromBlender([1.0, 6.9, 0.7]),
      this.start,
      fromBlender([1.62, 5.72, 1.8]),
      fromBlender([2.7, 5.05, 1.96]),
      fromBlender([3.95, 4.62, 1.6]),
      fromBlender([5.55, 4.25, 1.92]),
      fromBlender([7.6, 3.75, 1.58]),
      fromBlender([10.2, 3.0, 1.98]),
      fromBlender([13.4, 2.2, 1.7]),
    ];
    this.curve = new THREE.CatmullRomCurve3(this.points, false, 'catmullrom');
  }

  xAt(place: number) {
    if (place < 0) return lerp(this.start.x, LEFT_OF_SET, place / BEHIND_GLASS);
    // the river runs from the second point to the last but one
    const pieces = this.points.length - 1;
    return this.curve.getPoint((1 + clamp(place) * (pieces - 2)) / pieces).x;
  }
}
