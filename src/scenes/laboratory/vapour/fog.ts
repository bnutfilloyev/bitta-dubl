import * as THREE from 'three';
import { PREMULTIPLIED } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import { smoothstep } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './fog.frag.glsl?raw';
import vertexShader from './fog.vert.glsl?raw';

const PUFFS: Record<Quality['tier'], number> = { high: 52, mid: 34, low: 20 };

/** Cold fog slides down the flask, spreads over the bench and falls off its front edge. */
export class Fog extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor({ flask, mouth, bench }: Layout, shared: SharedUniforms, tier: Quality['tier']) {
    const count = PUFFS[tier];
    super(
      instances(new THREE.PlaneGeometry(2, 2), {
        // the first number spreads the puffs evenly over their way
        aSeed: Array.from({ length: count }, (_, i) => [
          i / count,
          Math.random(),
          Math.random(),
          Math.random(),
        ]),
      }),
      new THREE.ShaderMaterial({
        ...PREMULTIPLIED,
        uniforms: {
          ...shared,
          uFlask: { value: flask },
          uMouth: { value: mouth },
          uBench: { value: new THREE.Vector2(bench.y, bench.frontZ) },
          uFilmTime: { value: 0 },
          uAmount: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    // in front of the glass, behind the vapour
    this.renderOrder = 4.5;
    this.frustumCulled = false;
  }

  update({ t, isInSight }: Moment) {
    this.material.uniforms.uFilmTime.value = t;
    this.material.uniforms.uAmount.value =
      smoothstep(0.485, 0.6, t) * (1 - smoothstep(0.8, 0.93, t));
    this.visible = isInSight && t > 0.485 && t < 0.93;
  }
}
