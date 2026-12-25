import type * as THREE from 'three';
import { interleavedPoints } from '../../../effects/points';
import { GlowingPoints } from '../glowing-points';
import type { SharedUniforms } from '../shared-uniforms';
import vertexShader from './star-sparks.vert.glsl?raw';

/** What the star sheds on its way. The sparks drift apart and sink. */
export class StarSparks extends GlowingPoints {
  constructor(path: THREE.CatmullRomCurve3, shared: SharedUniforms, count: number) {
    const rows = Array.from({ length: count }, (_, i) => {
      const place = i / count;
      return [...path.getPoint(place).toArray(), place, Math.random()];
    });
    super(
      interleavedPoints(new Float32Array(rows.flat()), { position: 3, aPlace: 1, aSeed: 1 }),
      vertexShader,
      shared,
      { uStarPlace: { value: 0 } },
    );
  }

  fly(place: number, level: number) {
    this.material.uniforms.uStarPlace.value = place;
    this.update(level);
  }
}
