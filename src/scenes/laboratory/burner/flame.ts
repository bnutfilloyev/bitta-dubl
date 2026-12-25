import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './flame.frag.glsl?raw';
import vertexShader from './flame.vert.glsl?raw';

/** The blue gas flame under the flask. */
export class Flame extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(position: THREE.Vector3, shared: SharedUniforms) {
    super(
      new THREE.PlaneGeometry(0.3, 0.2).translate(0, 0.078, 0),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { ...shared, uHeat: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.position.copy(position);
    this.renderOrder = 3;
    this.frustumCulled = false;
  }

  update({ rise }: Moment) {
    this.material.uniforms.uHeat.value = 0.8 + 0.3 * rise;
  }
}
