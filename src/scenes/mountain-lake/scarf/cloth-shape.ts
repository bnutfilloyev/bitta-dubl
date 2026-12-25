import * as THREE from 'three';
import type { Quality } from '../../../engine/types';
import { SAMPLES } from './center-line';

const WEAVE: Record<Quality['tier'], { columns: number; strands: number }> = {
  high: { columns: 44, strands: 54 },
  mid: { columns: 30, strands: 54 },
  low: { columns: 20, strands: 34 },
};

/** Pieces of one strand of the fringe. */
const PIECES = 6;

/**
 * A grid of cloth and the fringe at both ends. `position` holds the sample of the center line and
 * the place across the cloth (0..1), the shader puts them where they belong. `aStrand` is 0 on the
 * cloth. On the fringe it holds the way along the strand (0..1), its side (-1 or 1) and a number
 * that is different for every strand.
 */
export function clothShape(tier: Quality['tier']) {
  const { columns, strands } = WEAVE[tier];
  const positions: number[] = [];
  const fringe: number[] = [];
  const triangles: number[] = [];

  for (let sample = 0; sample < SAMPLES; sample++) {
    for (let column = 0; column <= columns; column++) {
      positions.push(sample, column / columns, 0);
      fringe.push(0, 0, 0);
      if (sample === SAMPLES - 1 || column === columns) continue;
      const corner = sample * (columns + 1) + column;
      const next = corner + columns + 1;
      triangles.push(corner, next, corner + 1, corner + 1, next, next + 1);
    }
  }

  for (const end of [0, SAMPLES - 1]) {
    for (let strand = 0; strand < strands; strand++) {
      const first = positions.length / 3;
      const seed = strand + (end ? 100 : 1);
      for (let piece = 0; piece <= PIECES; piece++) {
        for (const side of [-1, 1]) {
          positions.push(end, (strand + 0.5) / strands, 0);
          fringe.push(piece / PIECES, side, seed);
        }
        if (piece === PIECES) continue;
        const corner = first + piece * 2;
        triangles.push(corner, corner + 1, corner + 2, corner + 2, corner + 1, corner + 3);
      }
    }
  }

  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shape.setAttribute('aStrand', new THREE.Float32BufferAttribute(fringe, 3));
  shape.setIndex(triangles);
  return shape;
}
