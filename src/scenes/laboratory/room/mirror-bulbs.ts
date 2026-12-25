import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { followCanvasHeight } from '../../../effects/points';
import type { Moment } from '../moment';
import fragmentShader from './mirror-bulbs.frag.glsl?raw';
import vertexShader from './mirror-bulbs.vert.glsl?raw';

/** The bulbs around the dressing mirror beside the set. */
export class MirrorBulbs extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(bulbs: THREE.Vector3[]) {
    super(
      new THREE.BufferGeometry().setFromPoints(bulbs),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { uIntensity: { value: 0 }, uCanvasHeight: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 6;
    this.frustumCulled = false;
    followCanvasHeight(this);
  }

  update({ time, presence, power }: Moment) {
    const flicker = 0.94 + 0.06 * Math.sin(time * 9);
    this.material.uniforms.uIntensity.value = Math.min(power, 1.3) * presence * flicker;
  }
}
