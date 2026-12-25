import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './road-streak.frag.glsl?raw';
import vertexShader from './road-streak.vert.glsl?raw';

/** The long reflection of a headlight on the wet road. It always runs towards the lens. */
export class RoadStreak extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(lamp: THREE.Vector3, { uEye }: SharedUniforms) {
    super(
      new THREE.PlaneGeometry(1, 1, 1, 12),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { uEye, uLamp: { value: lamp }, uLevel: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 5;
    this.frustumCulled = false;
  }

  update(level: number) {
    this.material.uniforms.uLevel.value = level;
    this.visible = level > 0.01;
  }
}
