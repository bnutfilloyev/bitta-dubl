import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './tube-lights.frag.glsl?raw';
import vertexShader from './tube-lights.vert.glsl?raw';

/** The glare around the fluorescent tubes. */
export class TubeLights extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor(tubes: Layout['tubes'], shared: SharedUniforms) {
    super(
      instances(new THREE.PlaneGeometry(2, 2), {
        aFrom: tubes.map(([from]) => from.toArray()),
        aTo: tubes.map(([, to]) => to.toArray()),
        aNumber: tubes.map((_, i) => [i]),
      }),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        side: THREE.DoubleSide,
        uniforms: { ...shared, uIntensity: { value: 0 }, uFlicker: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 6;
    this.frustumCulled = false;
  }

  update({ presence, power, unease }: Moment) {
    const { uIntensity, uFlicker } = this.material.uniforms;
    uIntensity.value = Math.min(power, 1.4) * 0.95 * (0.2 + 0.8 * presence);
    uFlicker.value = 0.05 + 0.15 * unease;
  }
}
