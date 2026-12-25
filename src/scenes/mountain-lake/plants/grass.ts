import * as THREE from 'three';
import { interleavedInstances } from '../../../effects/instances';
import type { Quality, SceneContext } from '../../../engine/types';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './grass.frag.glsl?raw';
import vertexShader from './grass.vert.glsl?raw';

const MEADOW: Record<Quality['tier'], { share: number; blades: number }> = {
  high: { share: 1, blades: 7 },
  mid: { share: 0.8, blades: 7 },
  low: { share: 0.6, blades: 5 },
};

/** One row of grass.bin, 32-bit floats. */
const TUFT = { aPlace: 3, aTurn: 1, aHeight: 1, aSeed: 1, aLight: 4 };

/** Tufts of dry grass on the shore. The gusts run over them in waves. */
export async function growGrass(context: SceneContext, shared: SharedUniforms) {
  const { share, blades } = MEADOW[context.quality.tier];
  const rows = new Float32Array(await context.loadBuffer('grass.bin'));
  const geometry = interleavedInstances(tuftShape(blades), rows, TUFT);
  geometry.instanceCount = Math.floor(geometry.attributes.aPlace.count * share);
  const grass = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: shared,
      vertexShader,
      fragmentShader,
    }),
  );
  grass.frustumCulled = false;
  return grass;
}

/** Each blade is a strip: x is its side, y the way from root to tip (0..1), z its number. */
function tuftShape(blades: number) {
  const positions: number[] = [];
  const triangles: number[] = [];
  for (let blade = 0; blade < blades; blade++) {
    const first = blade * 5;
    positions.push(-1, 0, blade, 1, 0, blade, -1, 0.5, blade, 1, 0.5, blade, 0, 1, blade);
    for (const corners of [
      [0, 1, 3],
      [0, 3, 2],
      [2, 3, 4],
    ]) {
      triangles.push(...corners.map((corner) => first + corner));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(triangles);
  return geometry;
}
