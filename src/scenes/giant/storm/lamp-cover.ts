import * as THREE from 'three';
import { plateau } from '../../../engine/math';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './lamp-cover.frag.glsl?raw';
import vertexShader from './lamp-cover.vert.glsl?raw';

const LAMP_TO_COVER = new THREE.Vector3(-0.75, -0.3, 0.62);

/**
 * A cloud of flying dust between the camera and the key lamp. It keeps the stand and the housing
 * out of the storm while the camera is inside the set.
 */
export class LampCover extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(lamp: THREE.Vector3, shared: SharedUniforms) {
    super(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...shared, uLevel: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.position.copy(lamp).add(LAMP_TO_COVER);
    this.renderOrder = 3;
    this.frustumCulled = false;
  }

  update({ t, airLevel }: Moment) {
    const level = plateau(t, 0.2, 0.27, 0.845, 0.9) * airLevel;
    this.material.uniforms.uLevel.value = level;
    this.visible = level > 0.004;
  }
}
