import * as THREE from 'three';
import type { Quality, Vec3 } from '../../../engine/types';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './mist.frag.glsl?raw';
import vertexShader from './mist.vert.glsl?raw';

interface Veil {
  middle: Vec3;
  size: [width: number, height: number];
  density: number;
}

/** From the far shore to the near one. */
const VEILS: Veil[] = [
  { middle: [-2.6, 0.62, -11.0], size: [10, 1.0], density: 0.3 },
  { middle: [-0.6, 0.6, -9.3], size: [9, 0.85], density: 0.13 },
  { middle: [-1.0, 0.62, -7.6], size: [11, 0.8], density: 0.06 },
];

/** Veils of mist drift over the lake. The headlights shine into them. */
export class Mist extends THREE.Group {
  constructor(shared: SharedUniforms, tier: Quality['tier']) {
    super();
    const veils = tier === 'low' ? VEILS.slice(0, 1) : VEILS;
    this.add(
      ...veils.map(({ middle, size, density }, i) => {
        const veil = new THREE.Mesh(
          new THREE.PlaneGeometry(...size).translate(...middle),
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { ...shared, uDensity: { value: density }, uSeed: { value: i * 7 } },
            vertexShader,
            fragmentShader,
          }),
        );
        veil.renderOrder = 2;
        veil.frustumCulled = false;
        return veil;
      }),
    );
  }
}
