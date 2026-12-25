import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import { smoothstep } from '../../../engine/math';
import type { Vec3 } from '../../../engine/types';
import fragmentShader from './wireframe-cap.frag.glsl?raw';
import vertexShader from './wireframe-cap.vert.glsl?raw';

/** Half of the cut through a skullcap, from the brim up. */
const OUTLINE: [radius: number, height: number][] = [
  [0.15, -0.012],
  [0.162, 0.01],
  [0.16, 0.04],
  [0.148, 0.056],
  [0.146, 0.092],
  [0.14, 0.138],
  [0.129, 0.185],
  [0.111, 0.23],
  [0.086, 0.27],
  [0.056, 0.3],
  [0.026, 0.318],
  [0.004, 0.324],
];
const SIDES = 26;
const HALF_HEIGHT = 0.155;

/** Lines of light as thin quads, because WebGL draws real lines only one pixel wide. */
export function createWireframeCap(uniforms: Record<string, THREE.IUniform>) {
  const lines = wires();
  // x is the side of the line, y goes from its start to its end
  const quad = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0);
  const cap = new THREE.Mesh(
    instances(quad, {
      aStart: lines.map(([start]) => start),
      aEnd: lines.map(([, end]) => end),
    }),
    new THREE.ShaderMaterial({
      ...ADDITIVE,
      side: THREE.DoubleSide,
      uniforms,
      vertexShader,
      fragmentShader,
    }),
  );
  cap.frustumCulled = false;
  cap.renderOrder = 2;
  return cap;
}

/** Rings, ribs, and a diagonal in every second field. */
function wires() {
  const lines: [start: Vec3, end: Vec3][] = [];
  OUTLINE.forEach((_, ring) => {
    const isTop = ring === OUTLINE.length - 1;
    for (let side = 0; side < SIDES; side++) {
      const corner = cornerAt(ring, side);
      lines.push([corner, cornerAt(ring, side + 1)]);
      if (isTop) continue;
      lines.push([corner, cornerAt(ring + 1, side)]);
      if (side % 2 === ring % 2) lines.push([corner, cornerAt(ring + 1, side + 1)]);
    }
  });
  return lines;
}

/** The upper part is pressed into four soft corners. */
function cornerAt(ring: number, side: number): Vec3 {
  const angle = (side / SIDES) * Math.PI * 2;
  const [outline, height] = OUTLINE[ring];
  const fold = 1 + 0.05 * Math.sin(angle * 4 + height * 9) * smoothstep(0.06, 0.16, height);
  const radius = outline * fold;
  return [radius * Math.cos(angle), height - HALF_HEIGHT, radius * Math.sin(angle)];
}
