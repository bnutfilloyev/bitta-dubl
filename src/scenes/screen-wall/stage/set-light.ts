import * as THREE from 'three';
import { plateau } from '../../../engine/math';
import type { SceneUniforms } from '../../../engine/scene-uniforms';
import type { SceneContext } from '../../../engine/types';
import type { Moment } from '../moment';

const NEAR_THE_CAR = new THREE.Color(0.46, 0.5, 0.6);
const STREET_LAMPS = new THREE.Color(0.8, 0.56, 0.4);
const WHOLE_STAGE = new THREE.Color(1.05, 1.02, 1.05);

/** Colours the baked light of the stage and lets the wall shine on it from both sides. */
export class SetLight {
  private readonly uniforms: SceneUniforms;

  constructor({ group, uniforms }: SceneContext) {
    const REACH = 3.4;
    this.uniforms = uniforms;
    [-3.6, 3.6].forEach((x, i) => {
      const lamp = group.localToWorld(new THREE.Vector3(x, 2.4, -9.2));
      uniforms.uLampPosition.value[i].set(lamp.x, lamp.y, lamp.z, REACH);
    });
  }

  update({ t, drive, power }: Moment, wallLight: THREE.Color[]) {
    // the film studio shows at both ends of the shot and falls back while the camera is inside
    const inside = plateau(t, 0.02, 0.13, 0.92, 1);
    this.uniforms.uTint.value
      .copy(NEAR_THE_CAR)
      .lerp(STREET_LAMPS, drive * 0.3)
      .lerp(WHOLE_STAGE, 1 - inside);
    wallLight.forEach((color, i) => {
      this.uniforms.uLampColor.value[i].copy(color).multiplyScalar(3.4 * power);
    });
  }
}
