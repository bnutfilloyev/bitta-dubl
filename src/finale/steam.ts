import * as THREE from 'three';
import { ADDITIVE } from '../effects/blending';
import '../shaders/chunks';
import fragmentShader from './steam.frag.glsl?raw';
import vertexShader from './steam.vert.glsl?raw';

/** The tea is still hot: its owner has only stepped away. */
export class Steam extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(position: THREE.Vector3) {
    super(
      new THREE.PlaneGeometry(0.22, 0.44).translate(0, 0.22, 0),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { uTime: { value: 0 }, uIntensity: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.position.copy(position);
    this.frustumCulled = false;
  }

  update(level: number, time: number) {
    this.material.uniforms.uIntensity.value = level;
    this.material.uniforms.uTime.value = time;
  }
}
