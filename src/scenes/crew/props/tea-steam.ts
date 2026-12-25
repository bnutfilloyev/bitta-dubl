import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import '../chunks';
import { TEA_CHAIR } from '../cues';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './tea-steam.frag.glsl?raw';
import vertexShader from './tea-steam.vert.glsl?raw';

/** The steam over the tea glasses. It is seen only as far as light falls on it. */
export class TeaSteam extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor({ teaGlasses }: Layout, { uTime }: SharedUniforms) {
    super(
      instances(new THREE.PlaneGeometry(0.1, 0.34).translate(0, 0.17, 0), {
        aGlass: teaGlasses.map((glass) => glass.toArray()),
      }),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { uTime, uIntensity: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 6;
  }

  update({ lamps, centerLight, presence }: Moment) {
    const light = lamps[TEA_CHAIR] + centerLight * 0.6 + 0.05;
    this.material.uniforms.uIntensity.value = light * presence * 0.55;
  }
}
