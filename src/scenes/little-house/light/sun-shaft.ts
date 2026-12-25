import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { lerp, smoothstep } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './sun-shaft.frag.glsl?raw';
import vertexShader from './sun-shaft.vert.glsl?raw';

/** From the window to a point below the floor, in metres. */
const LENGTH = 8.6;
const STEPS = { high: 24, mid: 15, low: 10 };

/** The light of the window in the haze. The lattice draws streaks in it. */
export class SunShaft extends THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial> {
  constructor(shared: SharedUniforms, quality: Quality) {
    super(
      new THREE.BoxGeometry(2, 2, 1).translate(0, 0, 0.5),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        defines: { LENGTH: LENGTH.toFixed(2), STEPS: STEPS[quality.tier] },
        uniforms: { ...shared, uIntensity: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 5;
  }

  update({ t, dusk, hazeLevel }: Moment) {
    this.visible = hazeLevel * (1 - dusk) > 0.003;
    this.material.uniforms.uIntensity.value =
      hazeLevel * lerp(0.047, 0.022, smoothstep(0.26, 0.56, t));
  }
}
