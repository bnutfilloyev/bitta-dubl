import * as THREE from 'three';
import { plateau } from '../../../engine/math';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './storm-veil.frag.glsl?raw';
import vertexShader from './storm-veil.vert.glsl?raw';

/**
 * Clouds that keep rolling in front of the painted storm. While the camera is inside the set they
 * also hide the upper edge and the sides of the cloth.
 */
export class StormVeil extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(shared: SharedUniforms) {
    super(
      curvedSheet(),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { ...shared, uLevel: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 1;
    this.frustumCulled = false;
  }

  update({ t, airLevel }: Moment) {
    const level = plateau(t, 0.15, 0.27, 0.86, 0.95) * airLevel;
    this.material.uniforms.uLevel.value = level;
    this.visible = level > 0.004;
  }
}

/** Hangs a little in front of the painted cloth: round at the sides, leaning over at the top. */
function curvedSheet() {
  const geometry = new THREE.PlaneGeometry(1, 1, 40, 12);
  const points = geometry.getAttribute('position');
  for (let i = 0; i < points.count; i++) {
    const across = points.getX(i) * 2.7;
    const up = points.getY(i) + 0.5;
    const depth = 12.05 - 2.76 * across * across - 0.9 * up * up;
    points.setXYZ(i, across * 7.45, -0.15 + up * 9.15, -depth);
  }
  return geometry;
}
