import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { RiverUniforms } from './ember-path';
import fragmentShader from './smoke.frag.glsl?raw';
import vertexShader from './smoke.vert.glsl?raw';

/** Smoke along the river, lit from inside by the embers. */
export class Smoke extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor(river: RiverUniforms, tier: Quality['tier'], random: () => number) {
    const count = tier === 'low' ? 7 : 15;
    const seeds = Array.from({ length: count }, (_, i) => [
      i / count,
      random(),
      random(),
      random(),
    ]);
    super(
      instances(new THREE.PlaneGeometry(1, 1), { aSeed: seeds }),
      new THREE.ShaderMaterial({
        defines: { RIVER_POINTS: river.uRiver.value.length },
        ...ADDITIVE,
        uniforms: { ...river },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 9;
  }
}
