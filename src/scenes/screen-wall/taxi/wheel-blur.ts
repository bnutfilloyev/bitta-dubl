import * as THREE from 'three';
import type { Car } from '../layout';
import vertexShader from '../set-space.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './wheel-blur.frag.glsl?raw';

const RIM_RADIUS = 0.236;
/** From the hub to just outside of the rim. */
const OUTWARDS = 0.094;

/** At speed the spokes melt into a disc in front of each wheel. */
export class WheelBlur extends THREE.Group {
  private readonly material: THREE.ShaderMaterial;

  constructor({ wheels, axle }: Car, shared: SharedUniforms) {
    super();
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...shared, uOpacity: { value: 0 } },
      vertexShader,
      fragmentShader,
    });
    const geometry = new THREE.CircleGeometry(RIM_RADIUS, 40);
    for (const { hub, isLeft } of wheels) {
      const outside = axle.clone().multiplyScalar(isLeft ? 1 : -1);
      const disc = new THREE.Mesh(geometry, this.material);
      disc.position.copy(hub).addScaledVector(outside, OUTWARDS);
      disc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), outside);
      disc.renderOrder = 1;
      this.add(disc);
    }
  }

  update(drive: number) {
    this.material.uniforms.uOpacity.value = drive * 0.86;
  }
}
