import * as THREE from 'three';
import { PREMULTIPLIED } from '../../../effects/blending';
import '../chunks';
import setSpaceVertex from '../set-space.vert.glsl?raw';

/**
 * A box of air whose vapour the shader marches through. The steps are few, so the box should fit
 * the vapour tightly.
 */
export class VapourBox extends THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial> {
  constructor(
    center: THREE.Vector3,
    steps: number,
    fragmentShader: string,
    uniforms: Record<string, THREE.IUniform>,
  ) {
    super(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.ShaderMaterial({
        ...PREMULTIPLIED,
        defines: { STEPS: steps },
        uniforms: { ...uniforms, uBoxCenter: { value: center } },
        vertexShader: setSpaceVertex,
        fragmentShader,
      }),
    );
    this.material.uniforms.uBoxSize = { value: this.scale };
    this.position.copy(center);
    this.renderOrder = 5;
    this.frustumCulled = false;
  }
}
