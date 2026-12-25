import * as THREE from 'three';
import { plateau } from '../../../engine/math';
import vertexShader from '../../../shaders/position.vert.glsl?raw';
import { isUpright } from '../camera';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './foreground.frag.glsl?raw';

/** Sand over the stage floor in front of the set, which only an upright picture shows. */
export class Foreground extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(shared: SharedUniforms) {
    super(
      new THREE.PlaneGeometry(15, 7).rotateX(-Math.PI / 2).translate(0, 0.014, 1.6),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...shared, uLevel: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 1;
    this.frustumCulled = false;
  }

  update({ t, airLevel }: Moment) {
    const level = plateau(t, 0.12, 0.26, 0.86, 0.96) * airLevel;
    this.material.uniforms.uLevel.value = level;
    this.visible = isUpright() && level > 0.004;
  }
}
