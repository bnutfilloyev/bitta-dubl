import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import vertexShader from '../../../shaders/position.vert.glsl?raw';
import '../chunks';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './night-sky.frag.glsl?raw';

/** The sky goes on above the painted cloth: a few stars, and after the wave a slow green veil. */
export class NightSky extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(shared: SharedUniforms) {
    super(
      bentSky(),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { ...shared, uLevel: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 1;
    this.frustumCulled = false;
  }

  update({ presence, livePower }: Moment) {
    this.material.uniforms.uLevel.value = presence * Math.min(livePower, 1);
  }
}

/** Follows the curve of the painted cloth, a little in front of it. */
function bentSky() {
  const sky = new THREE.PlaneGeometry(17, 9.4, 32, 1).translate(0, 7.3, -12.62);
  const { position } = sky.attributes;
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, position.getZ(i) + 0.85 * (position.getX(i) / 7.5) ** 2);
  }
  return sky;
}
