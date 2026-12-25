import * as THREE from 'three';
import { fromBlender } from '../../../engine/ring';
import type { SetInfo } from '../../../engine/types';
import type { Moment } from '../moment';

/** The wall with the windows, in metres across the set. */
export const WINDOW_WALL = -5.12;

/** The extra part of set.json, as far as the scene needs it. */
interface ClassroomExtra extends Record<string, unknown> {
  /** metres into the set */
  window_centers: number[];
  /** how far the light goes into the set and down on every metre from the windows */
  sun_slope: [inwards: number, down: number];
}

/** The low sun behind the three windows. The uniforms go with `#include <classroom_sunlight>`. */
export class Sunlight {
  readonly windowCenters: number[];
  readonly slope: { inwards: number; down: number };
  readonly uniforms;

  constructor({ extra }: SetInfo) {
    const { window_centers, sun_slope } = extra as ClassroomExtra;
    const [inwards, down] = sun_slope;
    this.windowCenters = window_centers;
    this.slope = { inwards, down };
    this.uniforms = {
      uSunSlope: { value: new THREE.Vector2(inwards, down) },
      uFirstWindow: { value: window_centers[0] },
      uWindowSpacing: { value: window_centers[1] - window_centers[0] },
      uToSun: { value: fromBlender([-1, inwards, down]).normalize() },
      uDarkness: { value: 0 },
    };
  }

  update({ darkness }: Moment) {
    this.uniforms.uDarkness.value = darkness;
  }
}
