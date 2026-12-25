import * as THREE from 'three';
import fragmentShader from '../shaders/glow.frag.glsl?raw';
import vertexShader from '../shaders/glow.vert.glsl?raw';
import { ADDITIVE } from './blending';

/** Round glow that always faces the camera: a lamp flare or the halo of a flame. */
export class Glow extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(
    position: THREE.Vector3,
    size: number,
    color: THREE.ColorRepresentation,
    private readonly intensity: number,
  ) {
    super(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uIntensity: { value: 0 },
          uSize: { value: size },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.position.copy(position);
    this.renderOrder = 7;
    this.frustumCulled = false;
  }

  get color() {
    return this.material.uniforms.uColor.value as THREE.Color;
  }

  update(level: number) {
    this.material.uniforms.uIntensity.value = level * this.intensity;
    this.visible = level > 0.003;
  }
}
