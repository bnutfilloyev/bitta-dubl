import * as THREE from 'three';
import { interleavedInstances } from '../../../effects/instances';
import type { Quality } from '../../../engine/types';
import fragmentShader from '../../../shaders/vertex-color.frag.glsl?raw';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import vertexShader from './grass.vert.glsl?raw';

/** Share of the blades that are drawn. */
const DENSITY: Record<Quality['tier'], number> = { high: 1, mid: 0.75, low: 0.5 };

/** Dry grass. Every blade bends in the wind, its share of the lamp light was traced in Blender. */
export class Grass extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor(file: ArrayBuffer, shared: SharedUniforms, tier: Quality['tier']) {
    super(
      interleavedInstances(blade(), new Int16Array(file), { aRoot: 4, aBlade: 4 }),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: shared,
        vertexShader,
        fragmentShader,
      }),
    );
    const { count } = this.geometry.getAttribute('aRoot');
    this.geometry.instanceCount = Math.round(count * DENSITY[tier]);
    this.frustumCulled = false;
  }
}

/** x is the side, y runs from the root to the tip. */
function blade() {
  const points = [-1, 0, 0, 1, 0, 0, -0.8, 0.5, 0, 0.8, 0.5, 0, 0, 1, 0];
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    .setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]);
}
