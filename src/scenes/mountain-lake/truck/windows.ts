import * as THREE from 'three';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import type { Painting } from '../water/painting';
import fragmentShader from './windows.frag.glsl?raw';
import vertexShader from './windows.vert.glsl?raw';

/** Dusty glass that mirrors the mountains. */
export function glaze(windows: THREE.Group, painting: Painting, shared: SharedUniforms) {
  for (const pane of windows.children) {
    if (!(pane instanceof THREE.Mesh)) continue;
    pane.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { ...shared, uPainting: painting },
      vertexShader,
      fragmentShader,
    });
    pane.renderOrder = 4;
  }
}
