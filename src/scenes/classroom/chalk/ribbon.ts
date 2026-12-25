import * as THREE from 'three';
import { PREMULTIPLIED } from '../../../effects/blending';
import type { RowLayout } from '../../../effects/interleaved';
import { interleavedPoints } from '../../../effects/points';
import type { Vec3 } from '../../../engine/types';

export interface RibbonLine {
  points: Vec3[];
  /** whatever else the shader needs to know about a point */
  valuesAt: (point: number) => number[];
}

/**
 * Lines with a width that always face the camera. Every point is there twice, once for each edge,
 * and knows its neighbours. The vertex shader pulls the edges apart, see `ribbon.glsl`.
 */
export function ribbonGeometry(lines: RibbonLine[], valueLayout: RowLayout) {
  const rows: number[] = [];
  const triangles: number[] = [];
  let corner = 0;
  for (const { points, valuesAt } of lines) {
    const last = points.length - 1;
    points.forEach((point, i) => {
      const previous = points[Math.max(0, i - 1)];
      const next = points[Math.min(last, i + 1)];
      const values = valuesAt(i);
      for (const side of [-1, 1]) rows.push(...point, ...previous, ...next, side, ...values);
      if (i < last) {
        triangles.push(corner, corner + 1, corner + 2, corner + 1, corner + 3, corner + 2);
      }
      corner += 2;
    });
  }
  const layout = { position: 3, aPrevious: 3, aNext: 3, aSide: 1, ...valueLayout };
  return interleavedPoints(new Float32Array(rows), layout).setIndex(triangles);
}

/** Chalk covers what is behind it and shines at the same time. */
export const CHALK_BLENDING = {
  ...PREMULTIPLIED,
  side: THREE.DoubleSide,
} as const;
