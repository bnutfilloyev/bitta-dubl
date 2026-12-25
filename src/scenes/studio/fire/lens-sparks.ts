import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { followCanvasHeight } from '../../../effects/points';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { RiverUniforms } from './ember-path';
import fragmentShader from './lens-sparks.frag.glsl?raw';
import vertexShader from './lens-sparks.vert.glsl?raw';

/** A few sparks that pass right in front of the lens, large and out of focus. */
export class LensSparks extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor({ uTime, uFilmTime }: RiverUniforms, tier: Quality['tier'], random: () => number) {
    const count = tier === 'low' ? 26 : 60;
    const seeds = Float32Array.from({ length: count * 3 }, random);
    super(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(seeds, 3)),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { uTime, uFilmTime, uLevel: { value: 0 }, uCanvasHeight: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 13;
    followCanvasHeight(this);
  }

  update(level: number) {
    this.material.uniforms.uLevel.value = level;
    this.visible = level > 0.01;
  }
}
