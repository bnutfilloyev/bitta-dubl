import * as THREE from 'three';
import { smoothstep } from '../../engine/math';
import type { SceneContext } from '../../engine/types';
import type { Moment } from './moment';

/** A small lamp that keeps the red hat in the picture until the lanterns take over. */
export class HatLamp {
  private readonly color: THREE.Color;

  constructor({ group, anchors, uniforms }: SceneContext) {
    const besideHat = anchors.hat.clone().add(new THREE.Vector3(-0.1, 0.02, 0.62));
    const { x, y, z } = group.localToWorld(besideHat);
    uniforms.uLampPosition.value[0].set(x, y, z, 0.55);
    this.color = uniforms.uLampColor.value[0];
  }

  update({ t, power }: Moment) {
    const level = power * (1 - 0.75 * smoothstep(0.36, 0.5, t));
    this.color.setRGB(3.4, 2.1, 1.9).multiplyScalar(level);
  }
}
