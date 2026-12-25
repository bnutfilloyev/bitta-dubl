import * as THREE from 'three';
import { LightPoints } from '../../effects/light-points';
import './chunks';
import type { SharedUniforms } from './shared-uniforms';

/** Sparks, moths and distant lamps. Their shaders write `#include <mayors_chair_points>`. */
export class GlowingPoints extends LightPoints {
  constructor(
    geometry: THREE.BufferGeometry,
    vertexShader: string,
    shared: SharedUniforms,
    uniforms: Record<string, THREE.IUniform> = {},
  ) {
    super(geometry, vertexShader, { ...shared, ...uniforms, uLevel: { value: 0 } });
  }

  update(level: number) {
    this.material.uniforms.uLevel.value = level;
    this.visible = level > 0.004;
  }
}

/** Three random numbers for each point, from which its shader makes a flight. */
export function randomFlights(count: number) {
  const seeds = Float32Array.from({ length: count * 3 }, Math.random);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(seeds, 3));
}
