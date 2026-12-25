import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './wet-reflection.frag.glsl?raw';
import vertexShader from './wet-reflection.vert.glsl?raw';

const WIDTH = 0.55;
const LENGTH = 2.6;
/** Just above the bumps of the baked ground. */
const HEIGHT = 0.085;

/** The light of a headlight, smeared over the wet ground. It always runs towards the eye. */
export class WetReflection extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  /** `eye` is the camera in set space, kept up to date by the engine. */
  constructor(
    { x, z }: THREE.Vector3,
    private readonly eye: THREE.Vector3,
    { uTime }: SharedUniforms,
  ) {
    super(
      new THREE.PlaneGeometry(WIDTH, LENGTH).rotateX(-Math.PI / 2).translate(0, 0, LENGTH / 2),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: {
          uTime,
          uColor: { value: new THREE.Color('#ffc982').multiplyScalar(0.55) },
          uLevel: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.position.set(x, HEIGHT, z);
    this.renderOrder = 4;
  }

  update(level: number) {
    this.material.uniforms.uLevel.value = level;
    this.visible = level > 0.004;
    this.rotation.y = Math.atan2(this.eye.x - this.position.x, this.eye.z - this.position.z);
  }
}
